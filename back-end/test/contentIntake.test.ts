import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHash, randomBytes } from "node:crypto";
import { mkdtemp, readdir, readFile, realpath, rm, stat } from "node:fs/promises";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { text } from "node:stream/consumers";
import { test } from "node:test";
import express from "express";
import { configureContentIntake, installContentIntake } from "../src/contentIntake.js";

test("content intake accepts authorized ZIPs into private storage only", async (context) => {
	const directory = await mkdtemp(join(await realpath(tmpdir()), "content-intake-"));
	const key = randomBytes(32).toString("hex");
	const config = await configureContentIntake(directory, key);
	const app = express();
	installContentIntake(app, config);
	const server = app.listen(0, "127.0.0.1");
	context.after(async () => {
		server.closeAllConnections();
		server.close();
		await rm(directory, { recursive: true });
	});
	await new Promise<void>(resolve => server.once("listening", resolve));
	const address = server.address();
	assert(address && typeof address !== "string");
	const target = `http://127.0.0.1:${address.port}/api/content-intake`;
	const zip = Buffer.from("UEsFBgAAAAAAAAAAAAAAAAAAAAAAAA==", "base64");
	const submit = (authorization: string, host = "jacobdanderson.net", contentType = "application/zip") =>
		new Promise<{ status?: number; cacheControl?: string; body: string }>((resolve, reject) => {
			const outgoing = request(target, {
				method: "POST",
				headers: { authorization, host, "content-type": contentType, "content-length": zip.length }
			}, async (response) => {
				try {
					resolve({
						status: response.statusCode,
						cacheControl: response.headers["cache-control"],
						body: await text(response)
					});
				}
				catch (error) {
					reject(error);
				}
			});
			outgoing.once("error", reject);
			outgoing.end(zip);
		});
	assert.equal((await submit("")).status, 401);
	assert.equal((await submit(`Bearer ${key}`, "music.jacobdanderson.net")).status, 404);
	assert.equal((await submit(`Bearer ${key}`, "jacobdanderson.net", "text/plain")).status, 415);
	assert.deepEqual(await readdir(directory), []);

	const response = await submit(`Bearer ${key}`);
	assert.equal(response.status, 201);
	assert.equal(response.cacheControl, "no-store");
	const receipt = JSON.parse(response.body) as { id: string; bytes: number; sha256: string };
	assert.match(receipt.id, /^[0-9a-f-]{36}$/);
	const file = join(directory, `${receipt.id}.zip`);
	assert.deepEqual(await readdir(directory), [`${receipt.id}.zip`]);
	assert.deepEqual(await readFile(file), zip);
	assert.equal((await stat(file)).mode & 0o777, 0o600);
	assert.equal(receipt.bytes, zip.length);
	assert.equal(receipt.sha256, createHash("sha256").update(zip).digest("hex"));
});
