import type { Express } from "express";
import type { FileHandle } from "node:fs/promises";
import { Buffer } from "node:buffer";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { link, lstat, open, realpath, unlink } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import process from "node:process";
import { isLoopbackRemoteAddress } from "./utils/projectAdmin.js";

export const CONTENT_INTAKE_MAX_BYTES = 100 * 1024 * 1024;
const intakePath = "/api/content-intake";
const zipSignatures = new Set(["504b0304", "504b0506"]);

export interface ContentIntake {
	directory: string;
	keyDigest: Buffer;
}

export async function configureContentIntake(directory?: string, key?: string): Promise<ContentIntake | undefined> {
	if (!directory && !key) return undefined;
	if (!directory || !isAbsolute(directory) || !key || !/^[0-9a-f]{64}$/.test(key)) {
		throw new Error("Invalid content intake configuration");
	}
	const metadata = await lstat(directory);
	if (!metadata.isDirectory() || metadata.uid !== process.getuid?.()
		|| (metadata.mode & 0o777) !== 0o700 || await realpath(directory) !== directory) {
		throw new Error("Content intake must use a private service-owned directory");
	}
	return { directory, keyDigest: createHash("sha256").update(key).digest() };
}

export function installContentIntake(app: Express, config?: ContentIntake) {
	let receiving = false;
	app.post(intakePath, async (request, response) => {
		response.set("Cache-Control", "no-store");
		if (!config || request.originalUrl !== intakePath || request.get("host") !== "jacobdanderson.net"
			|| !isLoopbackRemoteAddress(request.socket.remoteAddress)) {
			return response.status(404).end();
		}
		const authorization = request.get("authorization") ?? "";
		if (!/^Bearer [0-9a-f]{64}$/.test(authorization)
			|| !timingSafeEqual(config.keyDigest, createHash("sha256").update(authorization.slice(7)).digest())) {
			return response.status(401).set("WWW-Authenticate", "Bearer").end();
		}
		if (request.get("content-type") !== "application/zip" || request.get("content-encoding")) {
			return response.status(415).end();
		}
		const length = request.get("content-length") ?? "";
		if (!/^\d+$/.test(length)) return response.status(411).end();
		const expectedBytes = Number(length);
		if (expectedBytes > CONTENT_INTAKE_MAX_BYTES) return response.status(413).end();
		if (expectedBytes < 22) return response.status(400).end();
		if (receiving) return response.status(429).set("Retry-After", "5").end();
		receiving = true;

		const id = randomUUID();
		const partial = join(config.directory, `.${id}.part`);
		const deadline = setTimeout(() => request.destroy(), 120_000);
		const hash = createHash("sha256");
		let file: FileHandle | undefined;
		let created = false;
		let bytes = 0;
		let signature = Buffer.alloc(0);
		try {
			file = await open(partial, "wx", 0o600);
			created = true;
			for await (const chunk of request.iterator({ destroyOnReturn: false })) {
				if (!Buffer.isBuffer(chunk)) return response.status(400).end();
				bytes += chunk.length;
				if (bytes > expectedBytes) return response.status(413).end();
				if (signature.length < 4) {
					signature = Buffer.concat([signature, chunk.subarray(0, 4 - signature.length)]);
					if (signature.length === 4 && !zipSignatures.has(signature.toString("hex"))) {
						return response.status(400).end();
					}
				}
				hash.update(chunk);
				await file.writeFile(chunk);
			}
			if (bytes !== expectedBytes || !request.complete || response.destroyed) {
				return response.status(400).end();
			}
			await file.sync();
			await file.close();
			file = undefined;
			await link(partial, join(config.directory, `${id}.zip`));
			return response.status(201).json({ id, bytes, sha256: hash.digest("hex") });
		}
		catch {
			if (!response.destroyed) return response.status(503).end();
		}
		finally {
			clearTimeout(deadline);
			await file?.close().catch(() => undefined);
			if (created) await unlink(partial).catch(() => undefined);
			receiving = false;
		}
	});
}
