import type { Server } from "node:http";
import type { ContentIntake } from "./contentIntake.js";
import type { GalleryEdit, GalleryStore } from "./models/gallery.js";
import type { ProjectVisibilityMutation, ProjectVisibilityRecord } from "./models/projectVisibility.js";
import { Buffer } from "node:buffer";
import { realpathSync } from "node:fs";
import { isIP } from "node:net";
import path from "node:path";
import process, { env } from "node:process";
import { fileURLToPath } from "node:url";
import express from "express";
import helmet from "helmet";
import { MongoClient } from "mongodb";
import { z } from "zod";
import { configureContentIntake, installContentIntake } from "./contentIntake.js";
import { createGalleryStore, isGallery, isImageId } from "./models/gallery.js";
import { encodePixels, MAX_SIDE } from "./models/galleryPng.js";
import { createProjectVisibilityStore } from "./models/projectVisibility.js";
import { installMusicAdmin } from "./musicAdmin.js";
import { isProjectSlug } from "./projectCatalog.js";
import {
	parseProjectAdminAuditContext,
	PROJECT_ADMIN_ACTOR_HEADER,
	PROJECT_ADMIN_REQUEST_ID_HEADER
} from "./utils/adminAudit.js";
import { canReadDiagnostics, validateDiagnosticsConfiguration } from "./utils/diagnostics.js";
import { resolveMongoConfiguration } from "./utils/mongoConfiguration.js";
import {
	canUseProjectAdmin,
	isLoopbackRemoteAddress,
	PROJECT_ADMIN_HEADER,
	validateProjectAdminConfiguration
} from "./utils/projectAdmin.js";
import { logError } from "./utils/safeLog.js";

const READY_SUCCESS_CACHE_MS = 1_000;
const READY_FAILURE_CACHE_MS = 250;
const REQUEST_TIMEOUT_MS = 10_000;
const HEADERS_TIMEOUT_MS = 8_000;
const KEEP_ALIVE_TIMEOUT_MS = 5_000;
const MAX_REQUESTS_PER_SOCKET = 1_000;
const PUBLIC_DATABASE_CONCURRENCY = 4;
const ADMIN_DATABASE_CONCURRENCY = 1;
const LOOPBACK_LISTENERS = new Set(["127.0.0.1", "::1"]);
const projectVisibilityUpdateSchema = z.object({ visible: z.boolean() }).strict();

export interface DatabaseInfo {
	databaseName: string | null;
	host: string | null;
	name: string | null;
	readyState: number;
	usingVault: boolean;
}

export interface BackendServices {
	gallery?: GalleryStore;
	getDatabaseInfo: () => DatabaseInfo;
	getDatabaseState: () => number;
	listProjectVisibility: () => Promise<ProjectVisibilityRecord[]>;
	pingDatabase: () => Promise<void>;
	setProjectVisibility: (mutation: ProjectVisibilityMutation) => Promise<ProjectVisibilityRecord>;
}

export interface AppOptions {
	contentIntake?: ContentIntake;
	diagnosticsEnabled?: boolean;
	diagnosticsKey?: string;
	isProduction?: boolean;
	projectAdminEnabled?: boolean;
	projectAdminKey?: string;
	services: BackendServices;
	trustedProxies?: string;
}

interface CapacityGate {
	tryAcquire: () => (() => void) | undefined;
}

function createCapacityGate(limit: number): CapacityGate {
	let active = 0;
	return {
		tryAcquire() {
			if (active >= limit) return undefined;

			active += 1;
			let released = false;
			return () => {
				if (released) return;
				released = true;
				active -= 1;
			};
		}
	};
}

function sendDatabaseBusy(response: express.Response) {
	return response
		.status(503)
		.set({ "Cache-Control": "no-store", "Retry-After": "1" })
		.json({ ok: false, error: "busy" });
}

function createReadinessCheck(services: BackendServices): () => Promise<boolean> {
	let cached: { expiresAt: number; ok: boolean } | undefined;
	let pending: Promise<boolean> | undefined;

	return async () => {
		if (services.getDatabaseState() !== 1) return false;
		const now = Date.now();
		if (cached && cached.expiresAt > now) return cached.ok;
		if (pending) return pending;

		pending = services.pingDatabase().then(
			() => true,
			() => false
		).then((ok) => {
			cached = {
				expiresAt: Date.now() + (ok ? READY_SUCCESS_CACHE_MS : READY_FAILURE_CACHE_MS),
				ok
			};
			return ok;
		}).finally(() => {
			pending = undefined;
		});
		return pending;
	};
}

export function parseTrustedProxies(value: string | undefined): false | string[] {
	const configured = (value || "").trim();
	if (!configured) return false;

	const proxies = new Set<string>();
	for (const entry of configured.split(",").map(item => item.trim()).filter(Boolean)) {
		if (entry === "loopback") {
			proxies.add("127.0.0.1");
			proxies.add("::1");
			continue;
		}
		if (!isIP(entry)) {
			throw new Error("TRUST_PROXY_IPS must contain only exact IP addresses or the loopback alias.");
		}
		proxies.add(entry);
	}

	if (!proxies.size) return false;
	return [...proxies];
}

export function parsePort(value: string | undefined): number {
	const candidate = value || "3003";
	if (!/^\d+$/.test(candidate)) throw new Error("PORT must be an integer from 1 through 65535.");
	const port = Number(candidate);
	if (!Number.isSafeInteger(port) || port < 1 || port > 65_535) {
		throw new Error("PORT must be an integer from 1 through 65535.");
	}
	return port;
}

export function parseBooleanFlag(value: string | undefined, name: string, fallback = false): boolean {
	const candidate = (value || "").trim();
	if (!candidate) return fallback;
	if (candidate === "true") return true;
	if (candidate === "false") return false;
	throw new Error(`${name} must be either true or false.`);
}

export function parseHost(value: string | undefined): string {
	const candidate = (value || "127.0.0.1").trim();
	const validHostname = candidate
		.split(".")
		.every(label => (
			label.length >= 1
			&& label.length <= 63
			&& /^[a-z\d-]+$/i.test(label)
			&& !label.startsWith("-")
			&& !label.endsWith("-")
		));
	if (
		!candidate
		|| candidate.length > 253
		|| (!isIP(candidate) && candidate !== "localhost" && !validHostname)
	) {
		throw new Error("HOST must be a valid hostname or IP address.");
	}
	return candidate;
}

export function validateProductionListener(host: string, isProduction: boolean, allowPublicListener: boolean) {
	if (isProduction && !allowPublicListener && !LOOPBACK_LISTENERS.has(host)) {
		throw new Error("Production HOST must be an exact loopback IP unless ALLOW_PUBLIC_LISTENER=true.");
	}
}

export function createApp({
	contentIntake,
	diagnosticsEnabled = false,
	diagnosticsKey,
	isProduction = false,
	projectAdminEnabled = false,
	projectAdminKey,
	services,
	trustedProxies
}: AppOptions) {
	validateDiagnosticsConfiguration(diagnosticsEnabled, diagnosticsKey);
	validateProjectAdminConfiguration(projectAdminEnabled, projectAdminKey);

	const app = express();
	app.disable("x-powered-by");
	app.set("trust proxy", parseTrustedProxies(trustedProxies));
	app.use(
		helmet({
			strictTransportSecurity: isProduction
				? { includeSubDomains: true, maxAge: 63_072_000, preload: true }
				: false
		})
	);
	const publicDatabaseCapacity = createCapacityGate(PUBLIC_DATABASE_CONCURRENCY);
	const adminDatabaseCapacity = createCapacityGate(ADMIN_DATABASE_CONCURRENCY);
	installContentIntake(app, contentIntake);

	app.get("/api/projects/visibility", async (_request, response) => {
		const releaseCapacity = publicDatabaseCapacity.tryAcquire();
		if (!releaseCapacity) return sendDatabaseBusy(response);

		try {
			const records = await services.listProjectVisibility();
			return response
				.set("Cache-Control", "no-store")
				.json({ items: records.map(({ slug, visible }) => ({ slug, visible })) });
		}
		catch (error) {
			logError("Project visibility read failed", error);
			return response.status(503).set("Cache-Control", "no-store").json({ ok: false, error: "unavailable" });
		}
		finally {
			releaseCapacity();
		}
	});
	const parseProjectAdminJson = express.json({ limit: "2kb", strict: true, type: "application/json" });

	const requireAdmin: express.RequestHandler = (request, response, next) => {
		if (!projectAdminEnabled) {
			response.status(404).set("Cache-Control", "no-store").json({ ok: false, error: "not_found" });
			return;
		}
		if (
			!isLoopbackRemoteAddress(request.socket.remoteAddress)
			|| !canUseProjectAdmin({
				configuredKey: projectAdminKey,
				enabled: projectAdminEnabled,
				providedKey: request.get(PROJECT_ADMIN_HEADER)
			})
		) {
			response.status(403).set("Cache-Control", "no-store").json({ ok: false, error: "forbidden" });
			return;
		}
		const auditContext = parseProjectAdminAuditContext(
			request.get(PROJECT_ADMIN_ACTOR_HEADER),
			request.get(PROJECT_ADMIN_REQUEST_ID_HEADER)
		);
		if (!auditContext) {
			response.status(403).set("Cache-Control", "no-store").json({ ok: false, error: "forbidden" });
			return;
		}
		const host = request.get("Host")?.toLowerCase().split(":")[0];
		if (host === "music.jacobdanderson.net" && !["/api/admin/access", "/api/admin/music"].includes(request.path)) {
			response.sendStatus(404);
			return;
		}
		const collection = host === "photos.jacobdanderson.net" ? "photos" : host === "drawings.jacobdanderson.net" ? "drawings" : undefined;
		if (collection && request.path !== "/api/admin/access"
			&& request.path !== `/api/admin/gallery/${collection}` && !request.path.startsWith(`/api/admin/gallery/${collection}/`)) {
			response.status(404).set("Cache-Control", "no-store").end();
			return;
		}
		response.locals.projectAdminAudit = auditContext;
		next();
	};
	installMusicAdmin(app, requireAdmin);
	app.get("/api/admin/access", requireAdmin, (_request, response) => {
		response.set("Cache-Control", "no-store").sendStatus(204);
	});

	app.post("/api/admin/gallery/:gallery", requireAdmin, async (request, response, next) => {
		response.set("Cache-Control", "no-store");
		const gallery = request.params.gallery;
		if (!isGallery(gallery)) return response.sendStatus(404);
		if (!services.gallery) return response.sendStatus(503);
		if (!request.is("application/octet-stream") || request.get("Content-Encoding")) return response.sendStatus(415);
		const width = Number(request.get("X-Image-Width"));
		const height = Number(request.get("X-Image-Height"));
		let description: string;
		try {
			description = decodeURIComponent(request.get("X-Image-Description") || "").trim() || (gallery === "photos" ? "Untitled photo" : "Untitled drawing");
		}
		catch {
			return response.sendStatus(400);
		}
		if (![width, height].every(side => Number.isInteger(side) && side >= 1 && side <= MAX_SIDE)
			|| !description || description.length > 200 || /\p{Cc}/u.test(description)) {
			return response.sendStatus(400);
		}
		const release = adminDatabaseCapacity.tryAcquire();
		if (!release) return sendDatabaseBusy(response);
		try {
			await new Promise<void>((resolve, reject) => express.raw({
				type: "application/octet-stream",
				limit: width * height * 4,
				inflate: false
			})(request, response, error => error ? reject(error) : resolve()));
			if (!Buffer.isBuffer(request.body) || request.body.length !== width * height * 4) return response.sendStatus(400);
			const png = await encodePixels(width, height, request.body);
			const { actor, requestId } = response.locals.projectAdminAudit;
			const id = await services.gallery.publish({ gallery, width, height, description, actor, requestId }, png);
			return response.status(201).json({ id });
		}
		catch (error) { return next(error); }
		finally { release(); }
	});

	const edits = new Map<string, z.ZodType<GalleryEdit>>([
		["favorite", z.strictObject({ favorite: z.boolean() })],
		["visibility", z.strictObject({ visible: z.boolean() })],
		["move", z.union([z.strictObject({ direction: z.enum(["earlier", "later"]) }), z.strictObject({
			targetId: z.string().regex(/^[a-f0-9]{24}$/),
			placement: z.enum(["before", "after"])
		})])],
		["rename", z.strictObject({ description: z.string().trim().min(1).max(200).refine(value => !/\p{Cc}/u.test(value)) })],
		["delete", z.strictObject({ confirm: z.string().regex(/^[a-f0-9]{24}$/) })]
	]);
	app.post("/api/admin/gallery/:gallery/:id/:action", requireAdmin, parseProjectAdminJson, async (request, response) => {
		response.set("Cache-Control", "no-store");
		const { gallery, id, action } = request.params;
		const schema = typeof action === "string" && edits.get(action);
		if (!isGallery(gallery) || !isImageId(id) || !schema) return response.sendStatus(404);
		const payload = schema.safeParse(request.body);
		if (!payload.success || ("confirm" in payload.data && payload.data.confirm !== id)
			|| ("targetId" in payload.data && payload.data.targetId === id)) {
			return response.sendStatus(400);
		}
		if (!services.gallery) return response.sendStatus(503);
		const release = adminDatabaseCapacity.tryAcquire();
		if (!release) return sendDatabaseBusy(response);
		try {
			return response.sendStatus(await services.gallery.edit(gallery, id, payload.data, response.locals.projectAdminAudit));
		}
		catch (error) {
			logError("Gallery edit failed", error);
			return response.sendStatus(503);
		}
		finally { release(); }
	});

	app.get(["/api/admin/gallery/:gallery/hidden", "/api/admin/gallery/:gallery/hidden/:id"], requireAdmin, async (request, response) => {
		response.set("Cache-Control", "no-store");
		const { gallery, id } = request.params;
		const { before } = request.query;
		if (!isGallery(gallery) || (id !== undefined && !isImageId(id))) return response.sendStatus(404);
		if (before !== undefined && (!isImageId(before) || id)) return response.sendStatus(400);
		if (!services.gallery) return response.sendStatus(503);
		const release = adminDatabaseCapacity.tryAcquire();
		if (!release) return sendDatabaseBusy(response);
		try {
			if (!id) return response.json(await services.gallery.list(gallery, before, true));
			const image = await services.gallery.image(gallery, id, true, true);
			return image ? response.type("image/png").send(image) : response.sendStatus(404);
		}
		catch (error) {
			logError("Hidden gallery read failed", error);
			return response.sendStatus(503);
		}
		finally { release(); }
	});

	app.get(["/api/gallery/:gallery", "/api/gallery/:gallery/:id"], async (request, response) => {
		response.set("Cache-Control", "no-store");
		const { gallery, id } = request.params;
		const { before, preview } = request.query;
		if (!isGallery(gallery) || (id !== undefined && !isImageId(id))) return response.sendStatus(404);
		if (before !== undefined && !isImageId(before)) return response.sendStatus(400);
		if (preview !== undefined && (!id || preview !== "1")) return response.sendStatus(400);
		if (!services.gallery) return response.sendStatus(503);
		const release = publicDatabaseCapacity.tryAcquire();
		if (!release) return sendDatabaseBusy(response);
		try {
			if (!id) return response.json(await services.gallery.list(gallery, before));
			const image = await services.gallery.image(gallery, id, preview === "1");
			if (!image) return response.sendStatus(404);
			return response.type("image/png").set("Cache-Control", "public, no-cache, must-revalidate").send(image);
		}
		catch (error) {
			logError("Gallery read failed", error);
			return response.sendStatus(503);
		}
		finally { release(); }
	});

	app.patch(
		"/api/admin/projects/:slug",
		requireAdmin,
		parseProjectAdminJson,
		async (request, response) => {
			const slug = typeof request.params.slug === "string" ? request.params.slug : "";
			const payload = projectVisibilityUpdateSchema.safeParse(request.body);
			if (!isProjectSlug(slug) || !payload.success) {
				return response
					.status(400)
					.set("Cache-Control", "no-store")
					.json({ ok: false, error: "invalid_request" });
			}
			const releaseCapacity = adminDatabaseCapacity.tryAcquire();
			if (!releaseCapacity) return sendDatabaseBusy(response);

			try {
				const auditContext = response.locals.projectAdminAudit as {
					actor: string;
					requestId: string;
				};
				const record = await services.setProjectVisibility({
					...auditContext,
					slug,
					visible: payload.data.visible
				});
				return response.set("Cache-Control", "no-store").json({
					slug: record.slug,
					visible: record.visible
				});
			}
			catch (error) {
				logError("Project visibility update failed", error);
				return response
					.status(503)
					.set("Cache-Control", "no-store")
					.json({ ok: false, error: "unavailable" });
			}
			finally {
				releaseCapacity();
			}
		}
	);
	const sendProbe = (request: express.Request, response: express.Response, ok: boolean) => {
		const probe = response.status(ok ? 200 : 503).set("Cache-Control", "no-store");
		return request.method === "HEAD" ? probe.end() : probe.json({ ok });
	};
	const healthHandler: express.RequestHandler = (request, response) => sendProbe(request, response, true);
	const checkReadiness = createReadinessCheck(services);
	const readinessHandler: express.RequestHandler = async (request, response) => {
		return sendProbe(request, response, await checkReadiness());
	};

	for (const path of ["/healthz", "/api/healthz"]) {
		app.head(path, healthHandler);
		app.get(path, healthHandler);
	}
	for (const path of ["/readyz", "/api/readyz"]) {
		app.head(path, readinessHandler);
		app.get(path, readinessHandler);
	}

	app.get("/_dbinfo", (request, response) => {
		if (!diagnosticsEnabled) {
			return response.status(404).set("Cache-Control", "no-store").json({ ok: false, error: "not_found" });
		}

		if (
			!canReadDiagnostics({
				configuredKey: diagnosticsKey,
				enabled: diagnosticsEnabled,
				providedKey: request.get("x-internal-diagnostics-key")
			})
		) {
			return response.status(403).set("Cache-Control", "no-store").json({ ok: false, error: "forbidden" });
		}

		return response.set("Cache-Control", "no-store").json(services.getDatabaseInfo());
	});

	app.use((_request, response) => {
		response.status(404).set("Cache-Control", "no-store").json({ ok: false, error: "not_found" });
	});

	app.use(
		(
			_error: unknown,
			_request: express.Request,
			response: express.Response,
			_next: express.NextFunction
		) => {
			if (_error instanceof Error && "type" in _error && _error.type === "entity.parse.failed") {
				response
					.status(400)
					.set("Cache-Control", "no-store")
					.json({ ok: false, error: "invalid_request" });
				return;
			}
			if (_error instanceof Error && "type" in _error && _error.type === "entity.too.large") {
				response
					.status(413)
					.set("Cache-Control", "no-store")
					.json({ ok: false, error: "request_too_large" });
				return;
			}
			response.status(500).set("Cache-Control", "no-store").json({ ok: false, error: "internal_error" });
		}
	);

	return app;
}

async function listen(app: ReturnType<typeof createApp>, port: number, host: string): Promise<Server> {
	return await new Promise<Server>((resolve, reject) => {
		const server = app.listen(port, host);
		server.requestTimeout = REQUEST_TIMEOUT_MS;
		server.headersTimeout = HEADERS_TIMEOUT_MS;
		server.keepAliveTimeout = KEEP_ALIVE_TIMEOUT_MS;
		server.maxRequestsPerSocket = MAX_REQUESTS_PER_SOCKET;
		server.once("error", reject);
		server.once("listening", () => resolve(server));
	});
}

export async function main() {
	const isProduction = env.NODE_ENV === "production";
	const contentIntake = await configureContentIntake(env.CONTENT_INTAKE_DIRECTORY, env.CONTENT_INTAKE_KEY);
	const diagnosticsEnabled = parseBooleanFlag(
		env.ENABLE_INTERNAL_DIAGNOSTICS,
		"ENABLE_INTERNAL_DIAGNOSTICS"
	);
	const diagnosticsKey = env.INTERNAL_DIAGNOSTICS_KEY;
	validateDiagnosticsConfiguration(diagnosticsEnabled, diagnosticsKey);
	const projectAdminEnabled = parseBooleanFlag(env.ENABLE_PROJECT_ADMIN, "ENABLE_PROJECT_ADMIN");
	const projectAdminKey = env.PROJECT_ADMIN_PROXY_KEY;
	validateProjectAdminConfiguration(projectAdminEnabled, projectAdminKey);
	parseTrustedProxies(env.TRUST_PROXY_IPS);
	const host = parseHost(env.HOST);
	const port = parsePort(env.PORT);
	const allowPublicListener = parseBooleanFlag(env.ALLOW_PUBLIC_LISTENER, "ALLOW_PUBLIC_LISTENER");
	validateProductionListener(host, isProduction, allowPublicListener);

	const mongoConfiguration = await resolveMongoConfiguration();
	console.log(`Mongo startup: source=${mongoConfiguration.source}`);
	const mongoClient = new MongoClient(mongoConfiguration.uri, {
		connectTimeoutMS: 5_000,
		maxConnecting: 1,
		maxIdleTimeMS: 30_000,
		maxPoolSize: 3,
		minPoolSize: 0,
		serverSelectionTimeoutMS: 5_000,
		socketTimeoutMS: 5_000,
		timeoutMS: 3_000,
		waitQueueTimeoutMS: 1_000
	});
	await mongoClient.connect();
	try {
		const database = mongoClient.db();
		const projectVisibility = createProjectVisibilityStore(database);
		await projectVisibility.ensureIndexes();
		let databaseReady = true;

		const gallery = createGalleryStore(database);
		await gallery.ensureIndexes();
		const services: BackendServices = {
			gallery,
			getDatabaseInfo: () => ({
				databaseName: database.databaseName,
				host: null,
				name: database.databaseName,
				readyState: databaseReady ? 1 : 0,
				usingVault: mongoConfiguration.source === "vault"
			}),
			getDatabaseState: () => databaseReady ? 1 : 0,
			listProjectVisibility: projectVisibility.list,
			pingDatabase: async () => {
				await database.command({ ping: 1 }, { timeoutMS: 2_000 });
			},
			setProjectVisibility: projectVisibility.set
		};

		const app = createApp({
			contentIntake,
			diagnosticsEnabled,
			diagnosticsKey,
			isProduction,
			projectAdminEnabled,
			projectAdminKey,
			services,
			trustedProxies: env.TRUST_PROXY_IPS
		});
		const server = await listen(app, port, host);
		console.log(`Server listening on http://${host}:${port}`);

		let isShuttingDown = false;
		const shutdown = async (signal: NodeJS.Signals) => {
			if (isShuttingDown) return;
			isShuttingDown = true;
			console.log(`${signal} received, shutting down gracefully.`);

			try {
				if (server.listening) {
					const forceClose = setTimeout(() => server.closeAllConnections(), 10_000);
					forceClose.unref();
					server.closeIdleConnections();
					await new Promise<void>((resolve, reject) => {
						server.close(error => (error ? reject(error) : resolve()));
					});
					clearTimeout(forceClose);
				}
				databaseReady = false;
				await mongoClient.close();
				console.log("Graceful shutdown complete.");
				process.exitCode = 0;
			}
			catch (error) {
				logError("Graceful shutdown failed", error);
				process.exitCode = 1;
			}
		};

		process.once("SIGINT", () => void shutdown("SIGINT"));
		process.once("SIGTERM", () => void shutdown("SIGTERM"));
	}
	catch (error) {
		await mongoClient.close().catch(() => undefined);
		throw error;
	}
}

const entryPath = process.argv[1] ? path.resolve(process.argv[1]) : "";
const isMainModule = entryPath && (() => {
	try {
		return realpathSync(entryPath) === realpathSync(fileURLToPath(import.meta.url));
	}
	catch {
		return false;
	}
})();
if (isMainModule) {
	void main().catch((error) => {
		logError("Backend startup failed", error);
		process.exitCode = 1;
	});
}
