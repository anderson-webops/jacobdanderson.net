<script setup lang="ts">
import type { MusicTrack } from "~/utils/music";
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from "vue";
import MusicTrackPlayer from "~/components/MusicTrackPlayer.vue";
import { loadMusicCatalog, musicSections, musicTime, musicYear, soundcloudProfile } from "~/utils/music";

defineProps<{ standalone?: boolean }>();
const tracks = shallowRef<MusicTrack[]>([]);
const ready = ref(false);
const unavailable = ref(false);
const active = ref("");
const shuffleSection = ref<MusicTrack["section"]>();
const shuffledTrack = computed(() =>
	shuffleSection.value ? tracks.value.find(track => track.id === active.value) : undefined
);
let remaining: string[] = [];
const groups = computed(() =>
	musicSections.map(section => {
		const songs = tracks.value.filter(track => track.section === section.id);
		const playable = songs.filter(track => track.audio);
		const shuffleLabel = playable.length === songs.length ? "Shuffle" : `Shuffle ${playable.length}`;
		return { ...section, tracks: songs, playable, shuffleLabel };
	})
);
let request: AbortController | undefined;
onMounted(async () => {
	request = new AbortController();
	const section = musicSections.find(group => window.location.hash === `#${group.id}`);
	const interaction = new AbortController();
	const cancelJump = () => interaction.abort();
	if (section) {
		for (const event of ["wheel", "touchmove", "keydown", "pointerdown"]) {
			window.addEventListener(event, cancelJump, { passive: true, signal: interaction.signal });
		}
	}
	request.signal.addEventListener("abort", cancelJump, { once: true });
	const fallback: MusicTrack[] = [];
	const result = await loadMusicCatalog(fallback, request.signal);
	if (!request.signal.aborted) {
		tracks.value = result;
		unavailable.value = result === fallback;
		ready.value = true;
		await nextTick();
		if (section && !interaction.signal.aborted && window.location.hash === `#${section.id}`) {
			const heading = document.getElementById(section.id);
			heading?.focus({ preventScroll: true });
			heading?.scrollIntoView({ block: "start", behavior: "instant" });
		}
	}
	interaction.abort();
});
onBeforeUnmount(() => request?.abort());

function toggle(track: MusicTrack) {
	stopShuffle();
	active.value = active.value === track.id ? "" : track.id;
}

function stopShuffle() {
	shuffleSection.value = undefined;
	remaining = [];
}

function playNext() {
	const next = remaining.shift();
	if (next) {
		active.value = next;
	} else {
		active.value = "";
		stopShuffle();
	}
}

function shuffle(section: MusicTrack["section"], songs: MusicTrack[]) {
	if (shuffleSection.value === section) {
		active.value = "";
		stopShuffle();
		return;
	}
	remaining = songs.map(song => song.id);
	for (let index = remaining.length - 1; index > 0; index--) {
		const other = Math.floor(Math.random() * (index + 1));
		[remaining[index], remaining[other]] = [remaining[other]!, remaining[index]!];
	}
	shuffleSection.value = section;
	playNext();
}
</script>

<template>
	<div class="music-room">
		<a class="section-link back" :href="standalone ? 'https://jacobdanderson.net/extra' : '/extra'">
			<span aria-hidden="true">←</span> Galleries, music &amp; games
		</a>
		<div class="listening-room">
			<header class="sleeve">
				<img src="/images/music-sleeve.svg" alt="" width="768" height="768" />
				<div class="sleeve-caption">
					<h1>Music</h1>
					<p>Jacob Anderson</p>
					<div class="music-profile-links">
						<a :href="soundcloudProfile">SoundCloud <span aria-hidden="true">↗</span></a>
						<a href="https://www.youtube.com/@J.D.Al.MusicLogic"
							>YouTube <span aria-hidden="true">↗</span></a
						>
					</div>
				</div>
			</header>
			<div class="library" :aria-busy="!ready">
				<p v-if="unavailable" role="alert">Couldn’t load the music library.</p>
				<nav aria-label="Music sections" class="section-index">
					<a v-for="group in groups" :key="group.id" :href="`#${group.id}`">{{ group.label }}</a>
				</nav>
				<section v-for="group in groups" :key="group.id" :aria-labelledby="group.id">
					<div class="section-heading">
						<h2 :id="group.id" tabindex="-1">{{ group.label }}</h2>
						<button
							v-if="group.playable.length"
							class="shuffle"
							type="button"
							:aria-label="`${group.shuffleLabel} ${group.label}`"
							:aria-pressed="shuffleSection === group.id"
							@click="shuffle(group.id, group.playable)"
						>
							{{ group.shuffleLabel }}
						</button>
					</div>
					<template v-if="shuffleSection === group.id && shuffledTrack">
						<p class="shuffle-track" role="status">Now playing: {{ shuffledTrack.title }}</p>
						<MusicTrackPlayer :track="shuffledTrack" continuous @ended="playNext" />
					</template>
					<ol>
						<li
							v-for="(track, index) in group.tracks"
							:key="track.id"
							:class="{ selected: active === track.id }"
						>
							<div class="track-row">
								<span class="track-no" aria-hidden="true">{{
									String(index + 1).padStart(2, "0")
								}}</span>
								<button
									v-if="track.audio"
									class="track"
									type="button"
									:aria-expanded="!shuffleSection && active === track.id"
									:aria-describedby="
										musicYear(track)
											? `year-${track.id} duration-${track.id}`
											: `duration-${track.id}`
									"
									:aria-label="`${!shuffleSection && active === track.id ? 'Close player for' : 'Play'} ${track.title}`"
									@click="toggle(track)"
								>
									{{ track.title }}
								</button>
								<a
									v-else
									class="track"
									:href="track.permalink"
									:aria-label="`${track.title} on SoundCloud`"
									:aria-describedby="`year-${track.id} duration-${track.id}`"
								>
									{{ track.title }}
								</a>
								<span :id="`year-${track.id}`" class="year">{{ musicYear(track) }}</span>
								<span :id="`duration-${track.id}`" class="time">{{ musicTime(track.seconds) }}</span>
								<span v-if="!track.audio" class="external-mark" aria-hidden="true">↗</span>
								<span v-else class="play-mark" aria-hidden="true">{{
									active === track.id ? "■" : "▶"
								}}</span>
							</div>
							<MusicTrackPlayer
								v-if="!shuffleSection && active === track.id"
								:key="track.id"
								:track="track"
							/>
						</li>
					</ol>
					<p v-if="ready && !unavailable && !group.tracks.length">No recordings yet.</p>
				</section>
			</div>
		</div>
	</div>
</template>

<style scoped>
.music-room {
	container-type: inline-size;
	display: grid;
	grid-template-columns: minmax(0, 1fr);
	gap: 1.2rem;
}
.back {
	justify-self: start;
}
.back::after {
	content: none;
}
.listening-room {
	display: grid;
	grid-template-columns: minmax(12rem, 0.74fr) minmax(0, 1.4fr);
	gap: clamp(1.5rem, 5vw, 4.5rem);
	align-items: start;
}
.sleeve {
	position: sticky;
	top: 6rem;
	align-self: start;
}
.sleeve img {
	display: block;
	width: 100%;
	height: auto;
	border-radius: 3px;
	box-shadow: var(--shadow-card);
}
.sleeve-caption {
	padding-top: 1rem;
}
.sleeve h1 {
	margin: 0;
	font-size: clamp(2.5rem, 5vw, 4.8rem);
	line-height: 1;
}
.sleeve p {
	margin: 0.45rem 0;
	font-size: 1.15rem;
}
.music-profile-links {
	display: grid;
	justify-items: start;
}
.music-profile-links a {
	display: inline-block;
	padding: 0.45rem 0;
}
.library {
	container-type: inline-size;
	min-width: 0;
}
.section-index {
	display: flex;
	flex-wrap: wrap;
	gap: 0.25rem 1.25rem;
	padding-bottom: 1rem;
}
.section-index a {
	display: inline-flex;
	align-items: center;
	min-height: 44px;
	font-weight: 650;
}
.library section + section {
	margin-top: 2.6rem;
}
.section-heading {
	display: flex;
	align-items: baseline;
	flex-wrap: wrap;
	justify-content: space-between;
	gap: 0.25rem 1rem;
}
.shuffle {
	min-height: 44px;
	padding: 0.35rem 0.75rem;
	border: 1px solid var(--color-border-strong);
	border-radius: var(--radius-md);
}
.shuffle:hover,
.shuffle[aria-pressed="true"] {
	background: var(--color-accent-soft);
}
.shuffle-track {
	margin: 0 0.75rem;
}
.library h2 {
	margin: 0 0 0.55rem;
	scroll-margin-top: 0.5rem;
	font-size: clamp(1.7rem, 3vw, 2.3rem);
}
.library ol {
	list-style: none;
	padding: 0;
	border-top: 1px solid var(--color-border-strong);
}
.library li {
	border-bottom: 1px solid var(--color-border);
}
.track-row {
	position: relative;
	display: grid;
	grid-template-columns: 2ch minmax(0, 1fr) 4ch 4ch 1.4rem;
	gap: 0.8rem;
	align-items: center;
	width: 100%;
	min-height: 52px;
	padding: 0.6rem 0.55rem;
	text-align: left;
}
.track-no,
.year,
.time {
	font-size: 0.85rem;
	font-variant-numeric: tabular-nums;
	color: var(--color-text-muted);
}
.time {
	text-align: right;
}
.track {
	text-align: left;
	min-width: 0;
	font-weight: 600;
	overflow-wrap: anywhere;
}
.track::after {
	content: "";
	position: absolute;
	inset: 0;
}
.external-mark,
.play-mark {
	text-align: center;
	color: var(--color-accent-strong);
}
.play-mark {
	font-size: 0.74rem;
}
.track-row:hover,
.selected {
	background: var(--color-accent-soft);
}
@container (max-width: 43rem) {
	.listening-room {
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
	}
	.sleeve {
		position: static;
		display: flex;
		align-items: center;
		gap: 1.15rem;
	}
	.sleeve img {
		width: clamp(88px, 28vw, 150px);
	}
	.sleeve-caption {
		padding: 0;
	}
	.section-index {
		padding-bottom: 0.5rem;
	}
	.track-row {
		gap: 0.5rem;
		padding-inline: 0.25rem;
	}
}
@container (max-width: 22rem) {
	.sleeve {
		flex-wrap: wrap;
	}
	.track-row {
		grid-template-columns: 2ch minmax(0, 1fr) auto 1.4rem;
		gap: 0.25rem 0.5rem;
	}
	.track {
		grid-column: 2 / 4;
	}
	.external-mark,
	.play-mark {
		grid-area: 1 / 4;
	}
	.year {
		grid-column: 2;
	}
}
</style>
