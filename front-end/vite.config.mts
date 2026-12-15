// vite.config.ts
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { unheadVueComposablesImports } from "@unhead/vue";
import Vue from "@vitejs/plugin-vue";

import Unocss from "unocss/vite";
import AutoImport from "unplugin-auto-import/vite";
import Components from "unplugin-vue-components/vite";
import { defineConfig } from "vite";
import Layouts from "vite-plugin-vue-layouts-next";
import generateSitemap from "vite-ssg-sitemap";
import { VueRouterAutoImports } from "vue-router/unplugin";
import VueRouter from "vue-router/vite";
import { createCriticalCssRenderer } from "./scripts/critical-css.mts";
import { MUSIC_DOCUMENT, MUSIC_ORIGIN } from "./src/config/musicSite.ts";
import { GALLERY_SITES, galleryDocumentPath, galleryOrigin } from "./src/config/gallerySites.ts";
import { renderSsgDocumentHead } from "./src/utils/ssgHead.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, "dist");
const renderCriticalCss = createCriticalCssRenderer(distDir);

export default defineConfig(({ command }) => ({
	resolve: {
		alias: {
			"~": `${path.resolve(__dirname, "src")}/`,
			"@": `${path.resolve(__dirname, "src")}/`
		}
	},

	build: {
		// Avoid Lightning CSS native bindings during Linux ARM64 deploys.
		cssMinify: "esbuild"
	},

	css: {
		transformer: "postcss"
	},

	plugins: [
		/* 1️⃣  Router (must run before macros/layouts) */
		VueRouter({
			extensions: [".vue"],
			dts: "src/route-map.d.ts",
			watch: command === "serve" && !process.env.VITEST
		}),

		/* 2️⃣  Vue */
		Vue(),

		/* 3️⃣  Layouts */
		Layouts(),

		/* 4️⃣  Auto-import globals */
		AutoImport({
			include: [/\.[jt]sx?$/, /\.vue$/, /\.vue\?vue/, /\.md$/],
			imports: [
				"vue",
				unheadVueComposablesImports, // supplies useHead / useSeoMeta
				VueRouterAutoImports,
				{ "vue-router/auto": ["useLink"] }
			],
			eslintrc: {
				enabled: true,
				filepath: ".eslintrc-auto-import.json",
				globalsPropValue: true // all the auto-imports become readonly globals
			},
			dts: "src/auto-imports.d.ts",
			dirs: ["src/composables", "src/stores"],
			vueTemplate: true
		}),

		/* 5️⃣  Auto-register components */
		Components({
			extensions: ["vue"],
			include: [/\.vue$/, /\.vue\?vue/, /\.md$/],
			dts: "src/components.d.ts"
		}),

		/* 6️⃣  CSS / Markdown / Misc */
		Unocss(),
	],

	/* vitest */
	// https://github.com/vitest-dev/vitest
	test: {
		include: ["test/**/*.test.ts"],
		environment: "jsdom"
	},

	/* vite-ssg */
	// https://github.com/antfu/vite-ssg
	ssgOptions: {
		dirStyle: "nested",
		includedRoutes: paths => [...paths.filter(route => !route.includes(":") && !route.includes("*")), "/404"],
		script: "async",
		formatting: "minify",
		beastiesOptions: false,
		onPageRendered(_route, html, context) {
			return renderCriticalCss(renderSsgDocumentHead(html, context));
		},
		async onFinished() {
			await generateSitemap({
				exclude: [MUSIC_DOCUMENT, `${MUSIC_DOCUMENT}/admin`, "/admin", "/other-projects", "/404", ...GALLERY_SITES.flatMap(site => [galleryDocumentPath(site), `${galleryDocumentPath(site)}/admin`])],
				hostname: "https://jacobdanderson.net",
				robots: [
					{ userAgent: "GPTBot", disallow: "/" },
					{ userAgent: "ClaudeBot", disallow: "/" },
					{ userAgent: "Google-Extended", disallow: "/" },
					{ userAgent: "Googlebot", allow: "/", disallow: ["/admin", "/api"] },
					{ userAgent: "Bingbot", allow: "/", disallow: ["/admin", "/api"] },
					{ userAgent: "OAI-SearchBot", allow: "/", disallow: ["/admin", "/api"] },
					{ userAgent: "Claude-SearchBot", allow: "/", disallow: ["/admin", "/api"] },
					{ userAgent: "PerplexityBot", allow: "/", disallow: ["/admin", "/api"] },
					{ userAgent: "Perplexity-User", allow: "/", disallow: ["/admin", "/api"] },
					{ userAgent: "Claude-User", allow: "/", disallow: ["/admin", "/api"] },
					{ userAgent: "*", allow: "/", disallow: ["/admin", "/api"] }
				]
			});
			const robots = await readFile(path.join(distDir, "robots.txt"), "utf8");
			const standaloneSites = [
				...GALLERY_SITES.map(site => ({ origin: galleryOrigin(site), document: galleryDocumentPath(site) })),
				{ origin: MUSIC_ORIGIN, document: MUSIC_DOCUMENT }
			];
			await Promise.all(standaloneSites.map(async ({ origin, document }) => {
				const directory = path.join(distDir, document.slice(1));
				await Promise.all([
					writeFile(path.join(directory, "robots.txt"), robots.replace("https://jacobdanderson.net/sitemap.xml", `${origin}/sitemap.xml`)),
					writeFile(path.join(directory, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url></urlset>\n`)
				]);
			}));
		}
	},

	server: {
		proxy: {
			"/api": {
				target: process.env.VITE_API_PROXY_TARGET || "http://127.0.0.1:3003",
				changeOrigin: true
			}
		}
	}
}));
