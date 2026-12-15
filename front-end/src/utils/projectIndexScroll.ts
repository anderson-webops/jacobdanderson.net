import { nextTick, onBeforeUnmount, onMounted } from "vue";

let pending: Promise<boolean> | undefined;
let bookmark: { id: string; group: string; offset: number; scroll: number } | undefined;

export function useProjectIndexScroll(load: () => Promise<boolean>) {
	onMounted(() => {
		pending = load();
	});
	onBeforeUnmount(() => {
		pending = undefined;
		const cards = document.querySelectorAll<HTMLElement>(".other-projects-page article");
		const card = Array.from(cards).find(item => item.getBoundingClientRect().bottom > window.innerHeight / 2);
		const group = card?.closest("section")?.getAttribute("aria-labelledby");
		bookmark =
			card && group && window.scrollY > 0
				? { id: card.id, group, offset: card.getBoundingClientRect().top, scroll: window.scrollY }
				: undefined;
	});
}

export async function restoreProjectIndex(saved: { top: number; left: number }) {
	const request = pending;
	if (!request) return saved;
	const loaded = await request;
	await nextTick();
	if (pending !== request || !loaded) return false;
	if (bookmark && Math.abs(bookmark.scroll - saved.top) < 2) {
		const card = document.getElementById(bookmark.id);
		if (card) {
			card.focus({ preventScroll: true });
			return { el: card, top: bookmark.offset, behavior: "instant" as const };
		}
		const heading = document.getElementById(bookmark.group);
		if (heading) {
			heading.focus({ preventScroll: true });
			heading.scrollIntoView({ block: "start", behavior: "instant" });
			return false;
		}
		return { top: 0 };
	}
	return { ...saved, behavior: "instant" as const };
}
