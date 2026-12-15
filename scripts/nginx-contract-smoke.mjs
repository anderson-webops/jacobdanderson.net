import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { GALLERY_SITES, galleryDocumentPath, galleryOrigin } from "../front-end/src/config/gallerySites.ts";

import { MUSIC_DOCUMENT, MUSIC_HOST } from "../front-end/src/config/musicSite.ts";

const repositoryRoot = path.resolve(import.meta.dirname, "..");
const { galleryAliases } = JSON.parse(await readFile(path.join(repositoryRoot, "deploy/runtime-artifact.json"), "utf8"));
assert.deepEqual(galleryAliases, { "pictures.jacobdanderson.net": "photos.jacobdanderson.net" });
const nginxBinary = process.env.NGINX_BIN || "nginx";
const nginxVersionResult = spawnSync(nginxBinary, ["-v"], { encoding: "utf8" });

if (nginxVersionResult.error?.code === "ENOENT") {
	if (process.env.NGINX_REQUIRED === "true") throw new Error("Nginx is required but was not found.");
	console.log("Nginx contract smoke skipped because nginx is not installed.");
	process.exit(0);
}
if (nginxVersionResult.status !== 0) {
	throw new Error(`Unable to inspect Nginx: ${nginxVersionResult.stderr || nginxVersionResult.stdout}`);
}

const versionText = `${nginxVersionResult.stderr || ""}${nginxVersionResult.stdout || ""}`;
const versionMatch = versionText.match(/nginx\/(\d+)\.(\d+)\.(\d+)/);
if (!versionMatch) throw new Error(`Unable to parse Nginx version from: ${versionText.trim()}`);
const nginxVersion = versionMatch.slice(1).map(Number);
const supportsHttp2Directive = nginxVersion[0] > 1
	|| (nginxVersion[0] === 1 && nginxVersion[1] > 25)
	|| (nginxVersion[0] === 1 && nginxVersion[1] === 25 && nginxVersion[2] >= 1);
let trustedCertificate;

async function availablePort() {
	const server = net.createServer();
	await new Promise((resolve, reject) => {
		server.once("error", reject);
		server.listen(0, "127.0.0.1", resolve);
	});
	const address = server.address();
	if (!address || typeof address === "string") throw new Error("Expected an available TCP port.");
	await new Promise(resolve => server.close(resolve));
	return address.port;
}

async function listen(server) {
	await new Promise((resolve, reject) => {
		server.once("error", reject);
		server.listen(0, "127.0.0.1", resolve);
	});
	const address = server.address();
	if (!address || typeof address === "string") throw new Error("Expected a backend TCP listener.");
	return address.port;
}

function request(port, pathname, { body, headers = {}, hostname = "jacobdanderson.net", method = "GET" } = {}) {
	if (!trustedCertificate) throw new Error("The test certificate is not ready.");
	return new Promise((resolve, reject) => {
		const request = https.request({
			ca: trustedCertificate,
			headers: { Host: hostname, ...headers },
			host: "127.0.0.1",
			method,
			path: pathname,
			port,
			servername: hostname,
			timeout: 5_000
		}, (response) => {
			const chunks = [];
			response.on("data", chunk => chunks.push(chunk));
			response.on("end", () => resolve({
				body: Buffer.concat(chunks).toString("utf8"),
				headers: response.headers,
				status: response.statusCode
			}));
		});
		request.once("error", reject);
		request.once("timeout", () => request.destroy(new Error(`Timed out requesting ${pathname}.`)));
		request.end(body);
	});
}

function httpRequest(port, pathname, hostname = "jacobdanderson.net") {
	return new Promise((resolve, reject) => {
		const request = http.request({
			headers: { Host: hostname },
			host: "127.0.0.1",
			path: pathname,
			port,
			timeout: 5_000
		}, (response) => {
			const chunks = [];
			response.on("data", chunk => chunks.push(chunk));
			response.on("end", () => resolve({
				body: Buffer.concat(chunks).toString("utf8"),
				headers: response.headers,
				status: response.statusCode
			}));
		});
		request.once("error", reject);
		request.once("timeout", () => request.destroy(new Error(`Timed out requesting ${pathname}.`)));
		request.end();
	});
}

async function waitForNginx(port, child) {
	for (let attempt = 0; attempt < 50; attempt += 1) {
		if (child.exitCode !== null) throw new Error("Nginx exited before accepting requests.");
		try {
			const response = await request(port, "/healthz");
			if (response.status === 200) return;
		}
		catch {
			// The listener is still starting.
		}
		await new Promise(resolve => setTimeout(resolve, 100));
	}
	throw new Error("Nginx did not become ready for contract testing.");
}

const workDirectory = await mkdtemp(path.join(os.tmpdir(), "jacobdanderson-nginx-"));
let nginxProcess;
const backend = http.createServer((incoming, response) => {
	response.setHeader("Cache-Control", "no-store");
	response.setHeader("Content-Type", "application/json");
	response.end(JSON.stringify({
		headers: {
			actor: incoming.headers["x-portfolio-admin-actor"] || null,
			authorization: incoming.headers.authorization || null,
			key: incoming.headers["x-portfolio-admin-key"] || null,
			requestId: incoming.headers["x-portfolio-request-id"] || null
		},
		method: incoming.method,
		path: incoming.url
	}));
});

try {
	const backendPort = await listen(backend);
	const httpPort = await availablePort();
	const httpsPort = await availablePort();
	const staticRoot = path.join(workDirectory, "static");
	const acmeRoot = path.join(workDirectory, "acme");
	const certificate = path.join(workDirectory, "certificate.pem");
	const certificateKey = path.join(workDirectory, "certificate-key.pem");
	const passwordFile = path.join(workDirectory, "admin.htpasswd");
	const secretSnippet = path.join(workDirectory, "admin-secret.conf");
	const nginxConfig = path.join(workDirectory, "nginx.conf");
	const mediaRoot = path.join(workDirectory, "media");
	const musicSnippet = path.join(workDirectory, "music.locations.conf");
	const intakeSnippet = path.join(workDirectory, "content-intake.locations.conf");
	const musicFile = "/music-library/audio/recording-ab9876543210.mp3";
	const musicDirectory = path.join(staticRoot, MUSIC_DOCUMENT.slice(1));
	await mkdir(path.join(musicDirectory, "admin"), { recursive: true });
	await writeFile(path.join(musicDirectory, "admin/index.html"), "music sign-in");
	await mkdir(path.join(staticRoot, "extra/music"), { recursive: true });
	await mkdir(path.join(mediaRoot, "music-library/audio"), { recursive: true });
	await writeFile(path.join(mediaRoot, musicFile), "0123456789");
	await writeFile(path.join(mediaRoot, "music-library/catalog.json"), "{\"version\":1}");
	await writeFile(path.join(mediaRoot, "music-library/SHA256SUMS"), "private");
	await writeFile(path.join(staticRoot, "extra/music/index.html"), "embedded music");
	await writeFile(path.join(musicDirectory, "index.html"), "standalone music");
	await writeFile(musicSnippet, (await readFile(path.join(repositoryRoot, "deploy/nginx/jacobdanderson-music.locations.conf"), "utf8")).replaceAll("/srv/jacobdanderson.net/media", mediaRoot));
	await writeFile(intakeSnippet, (await readFile(path.join(repositoryRoot, "deploy/nginx/jacobdanderson-content-intake.locations.conf"), "utf8")).replace("127.0.0.1:3003", `127.0.0.1:${backendPort}`));

	await mkdir(path.join(staticRoot, "admin"), { recursive: true });
	await mkdir(path.join(acmeRoot, ".well-known", "acme-challenge"), { recursive: true });
	await mkdir(path.join(staticRoot, "404"), { recursive: true });
	await writeFile(path.join(staticRoot, "404/index.html"), "Page not found");
	await writeFile(path.join(staticRoot, "index.html"), "ok\n");
	await writeFile(path.join(staticRoot, "deployment.json"), "{\"commit\":\"synthetic\",\"ref\":\"v2.14.2\"}\n");
	await writeFile(path.join(staticRoot, "admin", "index.html"), "admin\n");
	for (const site of GALLERY_SITES) {
		const directory = path.join(staticRoot, galleryDocumentPath(site).slice(1));
		await mkdir(path.join(directory, "admin"), { recursive: true });
		await writeFile(path.join(directory, "admin/index.html"), `Manage ${site.gallery}\n`);
		await writeFile(path.join(directory, "index.html"), `<title>${site.title}</title>\n`);
		await writeFile(path.join(directory, "robots.txt"), `Sitemap: ${galleryOrigin(site)}/sitemap.xml\n`);
		await writeFile(path.join(directory, "sitemap.xml"), `<loc>${galleryOrigin(site)}/</loc>\n`);
	}
	await mkdir(path.join(staticRoot, "assets", "fonts"), { recursive: true });
	await writeFile(path.join(staticRoot, "assets", "fonts", "fixture.woff2"), "font fixture\n");
	await writeFile(path.join(acmeRoot, ".well-known", "acme-challenge", "contract-token"), "challenge-ok\n");
	await writeFile(passwordFile, "jacob:{PLAIN}test-password\n");
	await writeFile(secretSnippet, "proxy_set_header X-Portfolio-Admin-Key test-proxy-key-0123456789abcdef;\n");
	execFileSync("openssl", [
		"req",
		"-x509",
		"-newkey",
		"rsa:2048",
		"-nodes",
		"-days",
		"1",
		"-subj",
		"/CN=jacobdanderson.net",
		"-addext",
		`subjectAltName=DNS:jacobdanderson.net,${[...GALLERY_SITES.map(site => site.hostname), ...Object.keys(galleryAliases), MUSIC_HOST].map(host => `DNS:${host}`).join(",")}`,
		"-keyout",
		certificateKey,
		"-out",
		certificate
	], { stdio: "ignore" });
	trustedCertificate = await readFile(certificate);

	let virtualHost = await readFile(
		path.join(repositoryRoot, "deploy/nginx/jacobdanderson.conf.example"),
		"utf8"
	);
	virtualHost = virtualHost
		.replace("/etc/nginx/snippets/jacobdanderson-music.locations.conf", musicSnippet)
		.replace("server 127.0.0.1:3003;", `server 127.0.0.1:${backendPort};`)
		.replace("\tlisten 80;", `\tlisten 127.0.0.1:${httpPort};`)
		.replace("\tlisten [::]:80;", "")
		.replace("\tlisten 443 ssl;", `\tlisten 127.0.0.1:${httpsPort} ssl;`)
		.replace("\tlisten [::]:443 ssl;", "")
		.replace("\t# ssl_certificate /etc/letsencrypt/live/jacobdanderson.net/fullchain.pem;", `\tssl_certificate ${certificate};`)
		.replace("\t# ssl_certificate_key /etc/letsencrypt/live/jacobdanderson.net/privkey.pem;", `\tssl_certificate_key ${certificateKey};`)
		.replace("root /srv/jacobdanderson.net/current/front-end/dist;", `root ${staticRoot};`)
		.replace(`root ${staticRoot};`, `root ${staticRoot};\n\tinclude "${intakeSnippet}";`)
		.replace("root /var/www/acme;", `root ${acmeRoot};`)
		.replaceAll("/etc/nginx/jacobdanderson-admin.htpasswd", passwordFile)
		.replaceAll("/etc/nginx/snippets/jacobdanderson-admin-secret.conf", secretSnippet);
	if (!supportsHttp2Directive) {
		virtualHost = virtualHost
			.replace(`listen 127.0.0.1:${httpsPort} ssl;`, `listen 127.0.0.1:${httpsPort} ssl http2;`)
			.replace("\thttp2 on;", "");
	}

	let galleryHosts = await readFile(
		path.join(repositoryRoot, "deploy/nginx/jacobdanderson-gallery-sites.conf.example"),
		"utf8"
	);
	galleryHosts = galleryHosts
		.replaceAll("proxy_pass http://127.0.0.1:3003;", `proxy_pass http://127.0.0.1:${backendPort};`)
		.replaceAll("/etc/nginx/jacobdanderson-admin.htpasswd", passwordFile)
		.replaceAll("/etc/nginx/snippets/jacobdanderson-admin-secret.conf", secretSnippet)
		.replace("\tlisten 80;", `\tlisten 127.0.0.1:${httpPort};`)
		.replace("\tlisten [::]:80;", "")
		.replace("\tlisten 443 ssl;", `\tlisten 127.0.0.1:${httpsPort} ssl${supportsHttp2Directive ? "" : " http2"};`)
		.replace("\tlisten [::]:443 ssl;", "")
		.replace("\t# ssl_certificate /etc/letsencrypt/live/gallery-sites/fullchain.pem;", `\tssl_certificate ${certificate};`)
		.replace("\t# ssl_certificate_key /etc/letsencrypt/live/gallery-sites/privkey.pem;", `\tssl_certificate_key ${certificateKey};`)
		.replace("root /srv/jacobdanderson.net/current/front-end/dist;", `root ${staticRoot};`)
		.replace("root /var/www/acme;", `root ${acmeRoot};`);
	if (!supportsHttp2Directive) galleryHosts = galleryHosts.replace("\thttp2 on;", "");

	let musicHost = (await readFile(path.join(repositoryRoot, "deploy/nginx/jacobdanderson-music.conf.example"), "utf8"))
		.replaceAll("/etc/nginx/jacobdanderson-admin.htpasswd", passwordFile)
		.replaceAll("/etc/nginx/snippets/jacobdanderson-admin-secret.conf", secretSnippet)
		.replace("/etc/nginx/snippets/jacobdanderson-music.locations.conf", musicSnippet)
		.replace("\tlisten 80;", `\tlisten 127.0.0.1:${httpPort};`)
		.replace("\tlisten [::]:80;", "")
		.replace("\tlisten 443 ssl;", `\tlisten 127.0.0.1:${httpsPort} ssl${supportsHttp2Directive ? "" : " http2"};`)
		.replace("\tlisten [::]:443 ssl;", "")
		.replace("# ssl_certificate /etc/letsencrypt/live/music.jacobdanderson.net/fullchain.pem;", `ssl_certificate ${certificate};`)
		.replace("# ssl_certificate_key /etc/letsencrypt/live/music.jacobdanderson.net/privkey.pem;", `ssl_certificate_key ${certificateKey};`)
		.replace("root /srv/jacobdanderson.net/current/front-end/dist;", `root ${staticRoot};`)
		.replace("root /var/www/acme;", `root ${acmeRoot};`);
	if (!supportsHttp2Directive) musicHost = musicHost.replace("\thttp2 on;", "");

	const limits = await readFile(
		path.join(repositoryRoot, "deploy/nginx/jacobdanderson-rate-limits.conf.example"),
		"utf8"
	);
	await writeFile(nginxConfig, `
worker_processes 1;
pid ${path.join(workDirectory, "nginx.pid")};
error_log ${path.join(workDirectory, "error.log")} notice;
events { worker_connections 128; }
http {
	access_log off;
	client_body_temp_path ${path.join(workDirectory, "client-body")};
	proxy_temp_path ${path.join(workDirectory, "proxy")};
	fastcgi_temp_path ${path.join(workDirectory, "fastcgi")};
	uwsgi_temp_path ${path.join(workDirectory, "uwsgi")};
	scgi_temp_path ${path.join(workDirectory, "scgi")};
	${limits}
	${virtualHost}
	${galleryHosts}
	${musicHost}
}
`);
	await mkdir(path.join(workDirectory, "client-body"));
	await mkdir(path.join(workDirectory, "proxy"));
	execFileSync(nginxBinary, ["-p", `${workDirectory}/`, "-c", nginxConfig, "-t"], { stdio: "pipe" });

	nginxProcess = spawn(nginxBinary, ["-p", `${workDirectory}/`, "-c", nginxConfig, "-g", "daemon off;"], {
		stdio: ["ignore", "pipe", "pipe"]
	});
	await waitForNginx(httpsPort, nginxProcess);
	const challenge = await httpRequest(httpPort, "/.well-known/acme-challenge/contract-token");
	assert.equal(challenge.status, 200);
	assert.equal(challenge.body, "challenge-ok\n");
	const redirect = await httpRequest(httpPort, "/projects?from=http");
	assert.equal(redirect.status, 301);
	assert.equal(redirect.headers.location, "https://jacobdanderson.net/projects?from=http");

	assert.equal((await request(httpsPort, "/api/content-intake")).status, 405);
	const intake = await request(httpsPort, "/api/content-intake", {
		method: "POST",
		headers: { Authorization: "Bearer synthetic-fixture" }
	});
	assert.equal(intake.status, 200);
	assert.equal(JSON.parse(intake.body).headers.authorization, "Bearer synthetic-fixture");

	assert.equal((await httpRequest(httpPort, "/", MUSIC_HOST)).headers.location, `https://${MUSIC_HOST}/`);
	for (const [hostname, page, expected] of [[MUSIC_HOST, "/", "standalone music"], ["jacobdanderson.net", "/extra/music/", "embedded music"]]) {
		const served = await request(httpsPort, page, { hostname });
		assert.equal(served.body, expected);
		assert.ok(served.headers["content-security-policy"].includes("frame-src https://w.soundcloud.com;"));
		const catalog = await request(httpsPort, "/music-library/catalog.json", { hostname });
		assert.equal(catalog.status, 200);
		assert.equal(catalog.headers["content-type"], "application/json");
		const partial = await request(httpsPort, musicFile, { hostname, headers: { Range: "bytes=2-5" } });
		assert.equal(partial.status, 206);
		assert.equal(partial.body, "2345");
		assert.equal(partial.headers["content-type"], "audio/mpeg");
		assert.equal(partial.headers["content-range"], "bytes 2-5/10");
		assert.equal((await request(httpsPort, musicFile, { hostname, method: "HEAD" })).headers["content-length"], "10");
		assert.equal((await request(httpsPort, musicFile, { hostname, method: "POST" })).status, 405);
		assert.equal((await request(httpsPort, "/music-library/SHA256SUMS", { hostname })).status, 404);
	}
	for (const editor of ["photos", "drawings", "music"]) {
		for (const suffix of ["", "/?from=portfolio"]) {
			const alias = await request(httpsPort, `/extra/${editor}/admin${suffix}`);
			assert.equal(alias.status, 302);
			assert.equal(alias.headers.location, `https://${editor}.jacobdanderson.net/admin`);
		}
		assert.equal((await request(httpsPort, `/extra/${editor}/admin`, { method: "POST" })).status, 405);
	}
	const musicSignIn = await request(httpsPort, "/admin", { hostname: MUSIC_HOST });
	assert.equal(musicSignIn.body, "music sign-in");
	assert.equal(musicSignIn.headers["cache-control"], "no-store");
	assert.equal((await request(httpsPort, "/api/admin/music", { hostname: MUSIC_HOST })).status, 403);
	for (const pathname of ["/api/admin/projects", "/extra", `${MUSIC_DOCUMENT}/index.html`]) {
		assert.equal((await request(httpsPort, pathname, { hostname: MUSIC_HOST })).status, 404);
	}
	assert.ok((await request(httpsPort, "/")).headers["content-security-policy"].includes("frame-src 'none';"));

	const missing = await request(httpsPort, "/missing/portfolio-page");
	assert.equal(missing.status, 404);
	assert.equal(missing.body, "Page not found");
	assert.notEqual((await request(httpsPort, "/assets/missing.js")).body, missing.body);
	for (const pathname of ["/teaching", "/teaching/"]) {
		const response = await request(httpsPort, `${pathname}?from=old`);
		assert.equal(response.status, 308);
		const destination = new URL(response.headers.location);
		assert.equal(destination.pathname + destination.search, "/classes/?from=old");
	}
	const canonicalRelease = await request(httpsPort, "/deployment.json");
	assert.equal(canonicalRelease.status, 200);
	assert.deepEqual(JSON.parse(canonicalRelease.body), { commit: "synthetic", ref: "v2.14.2" });
	const releaseAlias = await request(httpsPort, "/release.json");
	assert.equal(releaseAlias.status, 307);
	const releaseDestination = new URL(releaseAlias.headers.location, `https://jacobdanderson.net:${httpsPort}`);
	assert.equal(releaseDestination.origin, `https://jacobdanderson.net:${httpsPort}`);
	assert.equal(releaseDestination.pathname, "/deployment.json");
	assert.equal(releaseAlias.headers["cache-control"], "no-store");
	assert.equal((await request(httpsPort, "/release.json", { method: "HEAD" })).status, 307);
	assert.equal((await request(httpsPort, "/release.json", { method: "POST" })).status, 405);

	for (const pathname of ["/healthz", "/readyz", "/api/healthz", "/api/readyz"]) {
		const response = await request(httpsPort, pathname, {
			headers: {
				"Authorization": "Bearer caller-controlled",
				"X-Portfolio-Admin-Actor": "spoofed",
				"X-Portfolio-Admin-Key": "spoofed",
				"X-Portfolio-Request-Id": "spoofed-request-id"
			}
		});
		assert.equal(response.status, 200, pathname);
		const payload = JSON.parse(response.body);
		assert.equal(payload.path, pathname);
		assert.deepEqual(payload.headers, { actor: null, authorization: null, key: null, requestId: null });
		assert.equal((await request(httpsPort, pathname, { method: "HEAD" })).status, 200);
		assert.equal((await request(httpsPort, pathname, { method: "POST" })).status, 405);
	}

	const publicResponse = await request(httpsPort, "/api/projects/visibility", {
		headers: {
			"Authorization": "Bearer caller-controlled",
			"X-Portfolio-Admin-Actor": "spoofed",
			"X-Portfolio-Admin-Key": "spoofed",
			"X-Portfolio-Request-Id": "spoofed-request-id"
		}
	});
	assert.equal(publicResponse.status, 200);
	assert.deepEqual(JSON.parse(publicResponse.body).headers, {
		actor: null,
		authorization: null,
		key: null,
		requestId: null
	});

	for (const pathname of ["/ADMIN", "/admin/index.html"]) {
		const redirect = await request(httpsPort, pathname);
		assert.equal(redirect.status, 308);
		assert.equal(new URL(redirect.headers.location).pathname, "/admin");
	}
	for (const pathname of ["/admin", "/admin/"]) {
		const page = await request(httpsPort, pathname);
		assert.equal(page.status, 200);
		assert.equal(page.headers["www-authenticate"], undefined);
		assert.equal(page.headers["cache-control"], "no-store");
	}
	assert.equal((await request(httpsPort, "/api/admin/access")).status, 403);
	assert.equal((await request(httpsPort, "/api/admin/gallery/photos", { method: "POST" })).status, 403);
	assert.equal((await request(httpsPort, "/api/admin/projects/oscre", { method: "PATCH" })).status, 403);
	const adminAuthorization = { Authorization: `Basic ${Buffer.from("jacob:test-password").toString("base64")}` };
	for (const [pathname, method] of [["/api/admin/access", "GET"], ["/api/admin/gallery/photos", "POST"], ["/api/admin/gallery/photos/0123456789abcdef01234567/rename", "POST"]]) {
		await new Promise(resolveSlot => setTimeout(resolveSlot, 550));
		const accepted = await request(httpsPort, pathname, { method, headers: adminAuthorization });
		assert.equal(accepted.status, 200);
		assert.equal(JSON.parse(accepted.body).headers.actor, "jacob");
		assert.equal(JSON.parse(accepted.body).headers.authorization, null);
	}
	const gallery = await request(httpsPort, "/api/gallery/drawings", { headers: adminAuthorization });
	assert.equal(gallery.status, 200);
	assert.deepEqual(JSON.parse(gallery.body).headers, { actor: null, authorization: null, key: null, requestId: null });
	const adminResponse = await request(httpsPort, "/api/admin/projects/oscre", {
		body: JSON.stringify({ visible: false }),
		headers: {
			"Authorization": `Basic ${Buffer.from("jacob:test-password").toString("base64")}`,
			"Content-Type": "application/json",
			"X-Portfolio-Admin-Actor": "spoofed",
			"X-Portfolio-Admin-Key": "spoofed",
			"X-Portfolio-Request-Id": "spoofed-request-id"
		},
		method: "PATCH"
	});
	assert.equal(adminResponse.status, 200);
	const adminPayload = JSON.parse(adminResponse.body);
	assert.equal(adminPayload.headers.actor, "jacob");
	assert.equal(adminPayload.headers.authorization, null);
	assert.equal(adminPayload.headers.key, "test-proxy-key-0123456789abcdef");
	assert.match(adminPayload.headers.requestId, /^[a-f0-9]{32}$/);
	assert.notEqual(adminPayload.headers.requestId, "spoofed-request-id");
	assert.equal((await request(httpsPort, "/api/not-a-route")).status, 404);

	for (const [hostname, canonical] of Object.entries(galleryAliases)) {
		const pathname = "/api/gallery/photos?before=0123456789abcdef01234567";
		for (const response of [await request(httpsPort, pathname, { hostname }), await httpRequest(httpPort, pathname, hostname)]) {
			assert.ok([301, 307].includes(response.status));
			assert.equal(response.headers.location, `https://${canonical}${pathname}`);
		}
		assert.equal((await request(httpsPort, "/api/admin/access", { hostname, method: "POST" })).status, 405);
	}
	for (const site of GALLERY_SITES) {
		const { hostname } = site;
		const origin = galleryOrigin(site);
		const home = await request(httpsPort, "/", { hostname });
		assert.equal(home.status, 200);
		assert.equal(home.body, `<title>${site.title}</title>\n`);
		assert.match(home.headers["content-type"], /^text\/html/);
		assert.equal(home.headers["x-content-type-options"], "nosniff");
		assert.equal((await request(httpsPort, "/", { hostname, method: "HEAD" })).status, 200);
		const redirect = await httpRequest(httpPort, "/?view=gallery", hostname);
		assert.equal(redirect.headers.location, `${origin}/?view=gallery`);
		assert.equal((await request(httpsPort, "/robots.txt", { hostname })).body, `Sitemap: ${origin}/sitemap.xml\n`);
		assert.equal((await request(httpsPort, "/sitemap.xml", { hostname })).body, `<loc>${origin}/</loc>\n`);
		assert.equal((await request(httpsPort, "/deployment.json", { hostname })).body, canonicalRelease.body);
		assert.equal((await request(httpsPort, "/assets/fonts/fixture.woff2", { hostname })).body, "font fixture\n");
		assert.equal((await request(httpsPort, `${galleryDocumentPath(site)}/index.html`)).status, 404);
		const media = `/api/gallery/${site.gallery}`;
		const image = `${media}/0123456789abcdef01234567?preview=1`;
		for (const pathname of [`${media}?before=0123456789abcdef01234567`, image]) {
			const response = await request(httpsPort, pathname, {
				hostname,
				headers: {
					"Authorization": "Bearer fixture",
					"X-Portfolio-Admin-Actor": "fixture",
					"X-Portfolio-Admin-Key": "fixture",
					"X-Portfolio-Request-Id": "fixture"
				}
			});
			assert.equal(response.status, 200);
			const payload = JSON.parse(response.body);
			assert.equal(payload.path, pathname);
			assert.deepEqual(payload.headers, { actor: null, authorization: null, key: null, requestId: null });
		}
		assert.equal((await request(httpsPort, image, { hostname, method: "HEAD" })).status, 200);
		assert.equal((await request(httpsPort, media, { hostname, method: "POST" })).status, 405);
		const other = site.gallery === "photos" ? "drawings" : "photos";
		await new Promise(resolveSlot => setTimeout(resolveSlot, 550));
		const admin = await request(httpsPort, "/admin", { hostname });
		assert.equal(admin.status, 200);
		assert.equal(admin.body, `Manage ${site.gallery}\n`);
		assert.equal(admin.headers["www-authenticate"], undefined);
		assert.equal(admin.headers["cache-control"], "no-store");
		assert.match(admin.headers["x-robots-tag"], /noindex/);
		const adminBase = `/api/admin/gallery/${site.gallery}`;
		await new Promise(resolveSlot => setTimeout(resolveSlot, 550));
		const denied = await request(httpsPort, `${adminBase}/hidden`, { hostname });
		assert.equal(denied.status, 403);
		assert.match(denied.headers["cache-control"], /no-store/);
		for (const [method, pathname] of [["GET", "/api/admin/access"], ["GET", `${adminBase}/hidden`], ["POST", `${adminBase}/0123456789abcdef01234567/visibility`], ["POST", `${adminBase}/0123456789abcdef01234567/rename`]]) {
			await new Promise(resolveSlot => setTimeout(resolveSlot, 550));
			const accepted = await request(httpsPort, pathname, { hostname, method, headers: adminAuthorization });
			assert.equal(accepted.status, 200);
			const proof = JSON.parse(accepted.body).headers;
			assert.equal(proof.actor, "jacob");
			assert.equal(proof.authorization, null);
			assert.equal(proof.key, "test-proxy-key-0123456789abcdef");
		}
		assert.equal((await request(httpsPort, `/api/admin/gallery/${other}/0123456789abcdef01234567/delete`, { hostname, method: "POST", headers: adminAuthorization })).status, 404);
		assert.equal((await request(httpsPort, `/api/admin/gallery/${other}/0123456789abcdef01234567/rename`, { hostname, method: "POST", headers: adminAuthorization })).status, 404);
		for (const pathname of [
			`/api/admin/gallery/${other}/hidden`,
			"/api/admin/projects/oscre",
			"/api/projects/visibility",
			"/index.html",
			"/extra/photos",
			`${galleryDocumentPath(site)}/index.html`,
			`${media}/invalid`,
			`/api/gallery/${other}`,
			`/api/gallery/${other}/0123456789abcdef01234567`
		]) {
			assert.equal((await request(httpsPort, pathname, { hostname })).status, 404, hostname + pathname);
		}
	}

	console.log(`Nginx ${nginxVersion.join(".")} edge contract passed for the portfolio, music and both gallery hosts.`);
}
finally {
	if (nginxProcess && nginxProcess.exitCode === null) {
		nginxProcess.kill("SIGTERM");
		await new Promise(resolve => nginxProcess.once("exit", resolve));
	}
	backend.closeAllConnections();
	await new Promise(resolve => backend.close(resolve));
	await rm(workDirectory, { force: true, recursive: true });
}
