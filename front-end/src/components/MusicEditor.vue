<script setup lang="ts">
import type { MusicTrack } from "~/utils/music";
import { musicSections, musicYear, readMusicCatalog } from "~/utils/music";

const props = defineProps<{ adminFetch: typeof fetch }>();
const tracks = ref<(MusicTrack & { hidden?: boolean })[]>([]);
const busy = ref(false);
const error = ref("");
const file = ref<HTMLInputElement>();
const list = ref<HTMLElement>();
const { picked, spot, reset, choose, down, move, up, cancelPointer, key } = useGalleryReorder(
	list,
	tracks,
	() => busy.value,
	(song, destination) => edit("reorder", song.id, destination),
	song => song.section
);
const removal = ref("");
const title = ref("");
const section = ref("in-progress");
async function reload() {
	const res = await props.adminFetch("/api/admin/music");
	if (!res.ok) throw new Error();
	tracks.value = readMusicCatalog(await res.json());
}
onMounted(() =>
	reload().catch(() => {
		error.value = "Couldn’t load the music library.";
	})
);
async function save(body: BodyInit, type: string, query = "") {
	if (busy.value) return;
	busy.value = true;
	error.value = "";
	try {
		const res = await props.adminFetch(`/api/admin/music${query}`, {
			method: "POST",
			headers: { "Content-Type": type },
			body
		});
		if (!res.ok) throw new Error();
		await reload();
		if (query && file.value) {
			file.value.value = "";
			title.value = "";
		}
	} catch {
		error.value = "Couldn’t save the change. Refresh and try again.";
	} finally {
		busy.value = false;
	}
}
function edit(action: string, id: string, value = {}) {
	removal.value = "";
	void save(JSON.stringify({ action, id, ...value }), "application/json");
}
function editYear(song: MusicTrack, event: Event) {
	const input = event.target as HTMLInputElement;
	const previous = musicYear(song);
	const year = input.valueAsNumber;
	input.value = previous === undefined ? "" : String(previous);
	if (Number.isInteger(year) && year >= 1900 && year <= 2100 && year !== previous) {
		edit("year", song.id, { year });
	}
}
async function upload() {
	const song = file.value?.files?.[0];
	if (!song) return;
	if (song.size > 48 * 1024 * 1024) {
		error.value = "Choose an MP3 under 48 MB.";
		return;
	}
	await save(
		song,
		"audio/mpeg",
		`?${new URLSearchParams({
			title: title.value.trim() || song.name.replace(/\.mp3$/i, ""),
			section: section.value
		})}`
	);
}
</script>

<template>
	<div ref="list" @keydown.esc="reset">
		<p id="music-order-help" class="visually-hidden">
			Pick a song, use the arrow keys to choose its position, then press Enter to drop. Escape cancels.
		</p>
		<form @submit.prevent="upload">
			<label>MP3 <input ref="file" type="file" accept=".mp3,audio/mpeg" required /></label>
			<label>Title <input v-model="title" maxlength="180" /></label>
			<label
				>Section
				<select v-model="section">
					<option v-for="group in musicSections" :key="group.id" :value="group.id">{{ group.label }}</option>
				</select></label
			>
			<button :disabled="busy">Add song</button>
		</form>
		<p v-if="error" role="alert">{{ error }}</p>
		<section v-for="group in musicSections" :key="group.id">
			<h2>{{ group.label }}</h2>
			<div
				v-for="song in tracks.filter(item => item.section === group.id)"
				:key="song.id"
				class="song"
				:data-item="song.id"
				:data-drop="spot?.targetId === song.id ? spot.placement : undefined"
			>
				<button
					type="button"
					class="reorder grip"
					:aria-label="`Reorder: ${song.title}`"
					aria-describedby="music-order-help"
					:aria-pressed="picked === song.id"
					:disabled="busy"
					@pointerdown="down($event, song)"
					@pointermove="move"
					@pointerup="up"
					@pointercancel="cancelPointer"
					@lostpointercapture="cancelPointer"
					@click="choose(song, $event)"
					@keydown="key($event, song)"
				>
					<GalleryIcon name="grip" />
				</button>
				<strong>{{ song.title }}</strong>
				<input
					class="track-year"
					type="number"
					min="1900"
					max="2100"
					placeholder="Year"
					:aria-label="`Last worked on: ${song.title}`"
					:value="musicYear(song)"
					:disabled="busy"
					@change="editYear(song, $event)"
				/>
				<select
					:aria-label="`Section for ${song.title}`"
					:value="song.section"
					:disabled="busy"
					@change="edit('move', song.id, { section: ($event.target as HTMLSelectElement).value })"
				>
					<option v-for="destination in musicSections" :key="destination.id" :value="destination.id">
						{{ destination.label }}
					</option>
				</select>
				<button
					:disabled="busy"
					:aria-label="(song.hidden ? 'Show ' : 'Hide ') + song.title"
					@click="edit('visibility', song.id, { hidden: !song.hidden })"
				>
					<GalleryIcon :name="song.hidden ? 'eye-off' : 'eye'" />
				</button>
				<button :disabled="busy" :aria-label="`Remove ${song.title}`" @click="removal = song.id">
					<GalleryIcon name="trash" />
				</button>
				<div v-if="removal === song.id">
					Remove “{{ song.title }}”? <button :disabled="busy" @click="edit('remove', song.id)">Remove</button>
					<button @click="removal = ''">Cancel</button>
				</div>
			</div>
		</section>
	</div>
</template>

<style scoped>
form,
.song {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 0.75rem;
	padding: 0.65rem 0;
}
.grip {
	cursor: grab;
	touch-action: none;
}
.track-year {
	width: 6rem;
	min-height: 44px;
}
.grip[aria-pressed="true"] {
	background: var(--color-accent-soft);
}
.song[data-drop="before"] {
	box-shadow: inset 0 2px var(--color-accent);
}
.song[data-drop="after"] {
	box-shadow: inset 0 -2px var(--color-accent);
}
strong {
	flex: 1 1 12rem;
}
section {
	margin-top: 2rem;
}
button,
select {
	min-height: 44px;
	padding: 0.4rem;
}
</style>
