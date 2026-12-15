import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { lstat, open, opendir, realpath } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const manifestName = ".runtime-manifest.json";
const maxMetadataBytes = 8 * 1024 * 1024;
const maxFileBytes = 128 * 1024 * 1024;
const maxInventoryBytes = 512 * 1024 * 1024;
const maxInventoryEntries = 50_000;
const maxPathDepth = 64;
const independentRequiredPaths = [
	"back-end/dist/server.js",
	"back-end/package-lock.json",
	"back-end/package.json",
	"front-end/dist/deployment.json",
	"front-end/dist/index.html"
];
async function withBoundedFile(absolutePath, limit, consume, expectedSize) {
	const descriptor = await open(absolutePath, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
	try {
		const metadata = await descriptor.stat();
		if (!metadata.isFile() || metadata.size > limit || (expectedSize !== undefined && expectedSize !== metadata.size)) {
			throw new Error(`Runtime artifact file exceeds its size or file-type bound: ${path.basename(absolutePath)}`);
		}
		const result = await consume(descriptor, metadata.size);
		if ((await descriptor.stat()).size !== metadata.size) {
			throw new Error(`Runtime artifact file changed during verification: ${path.basename(absolutePath)}`);
		}
		return result;
	}
	finally {
		await descriptor.close();
	}
}

async function hashFile(absolutePath, expectedSize) {
	return withBoundedFile(absolutePath, maxFileBytes, async (descriptor, size) => {
		const hash = createHash("sha256");
		let hashedBytes = 0;
		if (size > 0) {
			for await (const chunk of descriptor.createReadStream({ autoClose: false, end: size - 1, highWaterMark: 64 * 1024 })) {
				hash.update(chunk);
				hashedBytes += chunk.length;
			}
		}
		if (hashedBytes !== size) throw new Error(`Runtime artifact file ended early: ${path.basename(absolutePath)}`);
		return hash.digest("hex");
	}, expectedSize);
}

async function readMetadata(absolutePath) {
	return withBoundedFile(absolutePath, maxMetadataBytes, async (descriptor, size) => {
		const contents = Buffer.alloc(size);
		for (let offset = 0; offset < size;) {
			const { bytesRead } = await descriptor.read(contents, offset, size - offset, offset);
			if (bytesRead === 0) throw new Error(`Runtime artifact metadata ended early: ${path.basename(absolutePath)}`);
			offset += bytesRead;
		}
		return contents;
	});
}

function verifyStandaloneBackendLock(lock) {
	if (lock?.lockfileVersion !== 3 || !lock.packages || Array.isArray(lock.packages) || typeof lock.packages !== "object") {
		throw new Error("Standalone backend lock is missing its package inventory.");
	}
	let count = 0;
	for (const [packagePath, entry] of Object.entries(lock.packages)) {
		if (!packagePath) continue;
		const source = typeof entry?.resolved === "string" ? URL.parse(entry.resolved) : null;
		if (
			entry?.link || !source || source.origin !== "https://registry.npmjs.org"
			|| source.username || source.password || source.search || source.hash
			|| !source.pathname.endsWith(".tgz")
			|| typeof entry.integrity !== "string" || !/^sha512-[A-Za-z0-9+/]{86}==$/u.test(entry.integrity)
		) {
			throw new Error(`Standalone backend lock lacks trusted registry and SHA-512 metadata: ${packagePath}`);
		}
		count += 1;
	}
	if (count === 0) throw new Error("Standalone backend lock lists no registry packages.");
	return count;
}

if (process.argv[2] === "--check-backend-lock") {
	if (process.argv.length !== 4) throw new Error("Pass one standalone backend lockfile to check.");
	const lock = JSON.parse(await readMetadata(path.resolve(process.argv[3])));
	const count = verifyStandaloneBackendLock(lock);
	process.stdout.write(`Verified registry and SHA-512 metadata for ${count} standalone backend packages.\n`);
	process.exit(0);
}

const requestedRoot = path.resolve(process.argv[2] || ".runtime-artifact");
const requestedMetadata = await lstat(requestedRoot);
if (!requestedMetadata.isDirectory() || requestedMetadata.isSymbolicLink()) {
	throw new Error("Runtime artifact root must be a real directory, not a link.");
}
const artifactRoot = await realpath(requestedRoot);

async function inventory(directory, inventoryState, prefix = "", depth = 1) {
	for await (const entry of await opendir(directory)) {
		const relativePath = path.posix.join(prefix, entry.name);
		if (relativePath === manifestName) continue;
		inventoryState.count += 1;
		if (inventoryState.count > maxInventoryEntries || depth > maxPathDepth) {
			throw new Error("Runtime artifact exceeds its inventory count or depth bound.");
		}
		const absolutePath = path.join(directory, entry.name);
		const metadata = await lstat(absolutePath);
		if ((metadata.mode & 0o022) !== 0) throw new Error(`Artifact path is group/world writable: ${relativePath}`);
		if (metadata.isDirectory()) {
			inventoryState.directories.push(relativePath);
			await inventory(absolutePath, inventoryState, relativePath, depth + 1);
		}
		else if (metadata.isFile()) {
			inventoryState.bytes += metadata.size;
			if (inventoryState.bytes > maxInventoryBytes) throw new Error("Runtime artifact exceeds its total file-size bound.");
			inventoryState.files.push({
				hash: await hashFile(absolutePath, metadata.size),
				mode: metadata.mode & 0o777,
				path: relativePath,
				size: metadata.size,
				type: "file"
			});
		}
		else {
			throw new Error(`Runtime artifact contains a link or special file: ${relativePath}`);
		}
	}
}

function impliedDirectories(files) {
	const directories = new Set();
	for (const entry of files) {
		let directory = path.posix.dirname(entry.path);
		while (directory !== ".") {
			directories.add(directory);
			directory = path.posix.dirname(directory);
		}
	}
	return [...directories].sort();
}

const manifestBytes = await readMetadata(path.join(artifactRoot, manifestName));
const manifest = JSON.parse(manifestBytes);
if (manifest.schemaVersion !== 1 || manifest.service !== "jacobdanderson.net") {
	throw new Error("Runtime artifact manifest has an unsupported identity or schema version.");
}
if (!Array.isArray(manifest.files) || manifest.files.length > maxInventoryEntries) {
	throw new Error("Runtime artifact manifest exceeds its file-count bound.");
}
if (!/^[a-f0-9]{40}$/u.test(manifest.source?.commit || "")) {
	throw new Error("Runtime artifact manifest is missing a full source commit.");
}
if (process.env.RUNTIME_ARTIFACT_REQUIRE_CLEAN === "true" && manifest.source?.dirty !== false) {
	throw new Error("Production runtime artifacts must come from a clean source checkout.");
}
const expectedCommit = process.env.RUNTIME_ARTIFACT_EXPECT_COMMIT;
if (expectedCommit && !manifest.source.commit.startsWith(expectedCommit)) {
	throw new Error(`Runtime artifact source ${manifest.source.commit} does not match ${expectedCommit}.`);
}
const expectedBuildSdk = {
	schemaVersion: 1,
	repository: "anderson-webops/vitesse-nuxt-template",
	commit: "a4dd6f9fcce9bec4275c688d165b993cb7b5ef22",
	profile: "webops-locked-npm-v1",
	lockSha256: "232a07cfcd9bd7f742828f73185f5a9e34d1d5c80f43df1d678bdd0693f57164",
	payloadTreeSha256: "d60641190c5064268695e57ad3b0790b4a4aefe6c99e37b683f3530702c91227",
	archiveSha256: "937f92496a66d6a89955961eb2c70a8e873e4b407b1d4c09e77a0ddec0fafe4d"
};
const currentToolchain = manifest.toolchain?.node === "v26.13.1" && manifest.toolchain?.npm === "12.2.2"
	&& Object.keys(manifest.toolchain.buildSdk || {}).length === Object.keys(expectedBuildSdk).length
	&& Object.entries(expectedBuildSdk).every(([key, value]) => manifest.toolchain.buildSdk?.[key] === value);
const retainedPortfolio = process.env.RUNTIME_ARTIFACT_ALLOW_RETAINED_NODE26 === "true"
	&& process.env.RUNTIME_ARTIFACT_REQUIRE_CLEAN === "true"
	&& expectedCommit === "cb9194db7336fdc89558970012c8ecf159ed12e9"
	&& manifest.source.commit === expectedCommit
	&& manifest.source.tag === "v2.24.3"
	&& manifest.source.dirty === false
	&& createHash("sha256").update(manifestBytes).digest("hex") === "e52a767d8fcea29fcc0c53405b17cd04f83e92a0d61387f2ca98fccee1d1f890";
const retainedMusicBaseline = process.env.RUNTIME_ARTIFACT_ALLOW_RETAINED_NODE26 === "true"
	&& process.env.RUNTIME_ARTIFACT_REQUIRE_CLEAN === "true"
	&& expectedCommit === "d86b2fbf9b6b9b4de94e650e1ca67e2d09607131"
	&& manifest.source.commit === expectedCommit
	&& manifest.source.tag === "v2.23.5"
	&& manifest.source.dirty === false
	&& createHash("sha256").update(manifestBytes).digest("hex") === "1f18ad310e3b1f1098229e75fae54114d1b61a6925b56c2a124ddb7d3ffc2e69";
const retainedNode26 = process.env.RUNTIME_ARTIFACT_ALLOW_RETAINED_NODE26 === "true"
	&& process.env.RUNTIME_ARTIFACT_REQUIRE_CLEAN === "true"
	&& expectedCommit === "9109c6f4008c35f08e7f3f563a0f56d9c87adc0d"
	&& manifest.source.commit === expectedCommit
	&& manifest.source.dirty === false
	&& manifest.source.tag === "v2.14.7"
	&& manifest.toolchain?.node === "v26.13.0" && manifest.toolchain?.npm === "12.2.1"
	&& createHash("sha256").update(manifestBytes).digest("hex") === "884b17b6394768031f15dcb54a696fdb31f24b9a25794cad1eed751035a5fbf8";
const retainedToolchain = process.env.RUNTIME_ARTIFACT_ALLOW_RETAINED_NODE24 === "true"
	&& manifest.toolchain?.node === "v24.18.1" && manifest.toolchain?.npm === "12.0.2";
if (!currentToolchain && !retainedPortfolio && !retainedMusicBaseline && !retainedNode26 && !retainedToolchain) {
	throw new Error("Runtime artifact toolchain must identify the reviewed Node 26.13.1/npm 12.2.2 SDK or an explicitly permitted retained runtime.");
}
if (JSON.stringify(manifest.requiredPaths) !== JSON.stringify(independentRequiredPaths)) {
	throw new Error("Runtime artifact required-path contract does not match the independent verifier.");
}
if (!Array.isArray(manifest.writablePaths) || manifest.writablePaths.length !== 0) {
	throw new Error("Immutable runtime artifacts must not declare writable release paths.");
}

for (const relativePath of independentRequiredPaths) {
	const metadata = await lstat(path.join(artifactRoot, relativePath));
	if (!metadata.isFile() || metadata.isSymbolicLink()) {
		throw new Error(`Runtime artifact is missing required file: ${relativePath}`);
	}
}
for (const forbiddenPath of [
	".env",
	"back-end/.env",
	"front-end/.env",
	".git",
	".ai-work",
	"build-toolchain",
	"vendor",
	"node_modules",
	"scripts",
	"back-end/node_modules/npm"
]) {
	try {
		await lstat(path.join(artifactRoot, forbiddenPath));
		throw new Error(`Runtime artifact contains forbidden private/source path: ${forbiddenPath}`);
	}
	catch (error) {
		if (error instanceof Error && "code" in error && error.code === "ENOENT") continue;
		throw error;
	}
}

const actualInventory = { bytes: manifestBytes.length, count: 1, directories: [], files: [] };
await inventory(artifactRoot, actualInventory);
const actualDirectories = actualInventory.directories;
const actualFiles = actualInventory.files.sort((left, right) => left.path.localeCompare(right.path));
actualDirectories.sort();
if (JSON.stringify(actualDirectories) !== JSON.stringify(impliedDirectories(manifest.files || []))) {
	throw new Error("Runtime artifact directory inventory mismatch.");
}
if (JSON.stringify(actualFiles) !== JSON.stringify(manifest.files)) {
	const expected = new Map((manifest.files || []).map(entry => [entry.path, entry]));
	const actual = new Map(actualFiles.map(entry => [entry.path, entry]));
	const firstMismatch = [...new Set([...expected.keys(), ...actual.keys()])]
		.sort()
		.find(file => JSON.stringify(expected.get(file)) !== JSON.stringify(actual.get(file)));
	throw new Error(`Runtime artifact inventory or hash mismatch${firstMismatch ? ` at ${firstMismatch}` : ""}.`);
}

const backendPackage = JSON.parse(await readMetadata(path.join(artifactRoot, "back-end/package.json")));
const backendLock = JSON.parse(await readMetadata(path.join(artifactRoot, "back-end/package-lock.json")));
if (currentToolchain || retainedPortfolio) verifyStandaloneBackendLock(backendLock);
const dependencies = Object.keys(backendPackage.dependencies || {}).sort();
if (JSON.stringify(dependencies) !== JSON.stringify(manifest.productionDependencies)) {
	throw new Error("Runtime artifact production-dependency manifest is incomplete.");
}
if (
	backendPackage.allowScripts?.["esbuild@0.28.2"] !== false
	|| ((currentToolchain || retainedPortfolio || retainedMusicBaseline || retainedNode26) && backendPackage.allowScripts?.["fsevents@2.3.3"] !== false)
	|| backendPackage.allowScripts?.mongodb !== false
	|| backendLock.packages?.[""]?.name !== backendPackage.name
) {
	throw new Error("Runtime artifact backend install policy or standalone lock identity is invalid.");
}
const nativeBindings = actualFiles
	.filter(entry => entry.path.endsWith(".node"))
	.map(entry => ({ hash: entry.hash, path: entry.path }));
if (JSON.stringify(nativeBindings) !== JSON.stringify(manifest.nativeBindings)) {
	throw new Error("Runtime artifact native-binding inventory is incomplete.");
}

const deployment = JSON.parse(await readMetadata(path.join(artifactRoot, "front-end/dist/deployment.json")));
const deploymentCommit = String(deployment.commit || "");
if (
	deployment.ok !== true
	|| deployment.service !== "front-end"
	|| deployment.runtime !== "vite-ssg"
	|| !/^[a-f0-9]{12,40}$/u.test(deploymentCommit)
	|| !manifest.source.commit.startsWith(deploymentCommit)
) {
	throw new Error("Runtime artifact frontend identity does not match its source manifest.");
}
if ("nodeEnv" in deployment) throw new Error("Public deployment metadata exposes process environment details.");

process.stdout.write(`Verified runtime artifact with ${actualFiles.length} hashed files.\n`);
