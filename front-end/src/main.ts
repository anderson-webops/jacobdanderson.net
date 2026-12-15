import type { RouteRecordRaw } from "vue-router";
import type { GallerySite } from "./config/gallerySites";
import type { UserModule } from "~/types.ts";
import { setupLayouts } from "virtual:generated-layouts";
import { ViteSSG } from "vite-ssg";

import { routes } from "vue-router/auto-routes";
import App from "./App.vue";
import { installAnalyticsPrivacy, isAdministrationRoute } from "./config/analytics";
import { GALLERY_SITES, galleryDocumentPath, galleryOrigin } from "./config/gallerySites";
import {
	MUSIC_DESCRIPTION,
	MUSIC_DOCUMENT,
	MUSIC_HOST,
	MUSIC_ORIGIN,
	MUSIC_ROUTE,
	MUSIC_TITLE
} from "./config/musicSite";
import { installAnalyticsPageviews } from "./utils/analytics";
import { restoreProjectIndex } from "./utils/projectIndexScroll";
import { installSsgHeadBridge } from "./utils/ssgHead";
// Assuming you have styles defined in these files
import "@unocss/reset/tailwind.css";
import "./styles/main.css";
import "uno.css";

const currentGallerySite = import.meta.env.SSR
	? undefined
	: GALLERY_SITES.find(site => site.hostname === window.location.hostname);

function standaloneGalleryRoute(site: GallerySite, admin = false, standalone = false): RouteRecordRaw {
	const base = standalone ? "" : galleryDocumentPath(site);
	return {
		path: admin ? `${base}/admin` : base || "/",
		component: admin ? () => import("./pages/admin.vue") : () => import("./components/GalleryPage.vue"),
		props: admin ? { collection: site.gallery } : { gallery: site.gallery, standalone: true },
		meta: {
			layout: "default",
			wideGallery: !admin,
			standaloneGallery: true,
			galleryCanonicalUrl: `${galleryOrigin(site)}/${admin ? "admin" : ""}`,
			title: admin ? `Manage ${site.gallery} | Jacob Anderson` : site.title,
			description: admin ? `Manage ${site.gallery}.` : site.description,
			...(admin ? { robots: "noindex,nofollow" } : {})
		}
	};
}

const currentMusicSite = !import.meta.env.SSR && window.location.hostname === MUSIC_HOST;
function standaloneMusicRoute(path: string, admin = false): RouteRecordRaw {
	return {
		path,
		component: admin ? () => import("./pages/admin.vue") : () => import("./components/MusicRoom.vue"),
		props: admin ? { music: true } : { standalone: true },
		meta: {
			layout: "default",
			standaloneGallery: true,
			galleryCanonicalUrl: `${MUSIC_ORIGIN}/${admin ? "admin" : ""}`,
			...(admin ? { robots: "noindex,nofollow" } : {}),
			title: MUSIC_TITLE,
			description: MUSIC_DESCRIPTION
		}
	};
}

const appRoutes = currentMusicSite
	? [standaloneMusicRoute("/"), standaloneMusicRoute("/admin", true)]
	: currentGallerySite
		? [
				standaloneGalleryRoute(currentGallerySite, false, true),
				standaloneGalleryRoute(currentGallerySite, true, true)
			]
		: [
				...routes,
				...(import.meta.env.SSR
					? [standaloneMusicRoute(MUSIC_DOCUMENT), standaloneMusicRoute(`${MUSIC_DOCUMENT}/admin`, true)]
					: []),
				...(import.meta.env.SSR
					? GALLERY_SITES.flatMap(site => [standaloneGalleryRoute(site), standaloneGalleryRoute(site, true)])
					: [])
			];

// https://github.com/antfu/vite-ssg
export const createApp = ViteSSG(
	App,
	{
		routes: setupLayouts(appRoutes),
		base: import.meta.env.BASE_URL,
		scrollBehavior(to, from, savedPosition) {
			if (savedPosition && /^\/other-projects\/?$/.test(to.path)) return restoreProjectIndex(savedPosition);
			if (savedPosition && to.path === "/" && /^\/projects\/?$/.test(from.path) && from.hash) {
				const links = document.querySelectorAll<HTMLAnchorElement>(".feature-card a");
				Array.from(links)
					.find(link => link.hash === from.hash)
					?.focus({ preventScroll: true });
			}
			if (savedPosition) return savedPosition;
			if (to.path === from.path && !to.hash && to.query.category !== from.query.category) return false;
			if (to.hash) {
				const target = document.getElementById(to.hash.slice(1));
				if (!target) return false;
				if (target.matches(".projects-page article")) {
					target.querySelector("details")?.setAttribute("open", "");
					target.querySelector("h2")?.focus({ preventScroll: true });
				}
				if (target.closest(".music-room")) return false;
				const header = document.querySelector(".site-header")?.getBoundingClientRect().height ?? 0;
				return { el: target, top: header + 23 };
			}

			return { left: 0, top: 0 };
		}
	},
	ctx => {
		if (ctx.isClient && !currentGallerySite && !currentMusicSite) {
			const adminDocument = /^\/admin\/?$/iu.test(window.location.pathname);
			const musicDocument = [MUSIC_ROUTE, `${MUSIC_ROUTE}/`, `${MUSIC_ROUTE}/index.html`].includes(
				window.location.pathname
			);
			ctx.router.beforeEach(to => {
				if (to.path === `${MUSIC_ROUTE}/index.html`)
					return { path: MUSIC_ROUTE, hash: to.hash, query: to.query, replace: true };
				const musicDestination = to.path === MUSIC_ROUTE || to.path === `${MUSIC_ROUTE}/`;
				if (isAdministrationRoute(to) === adminDocument && musicDestination === musicDocument) return true;
				const destination = new URL(to.fullPath, window.location.origin);
				if (destination.origin === window.location.origin)
					window.location.assign(isAdministrationRoute(to) ? "/admin" : destination.href);
				return false;
			});
			installAnalyticsPrivacy(window);
			ctx.app.onUnmount(installAnalyticsPageviews(ctx.router, window));
		}
		installSsgHeadBridge(ctx);
		Object.values(
			import.meta.glob<{
				install: UserModule;
			}>("./modules/*.ts", { eager: true })
		).forEach(i => i.install?.(ctx));
	},
	{ useHead: false }
);
