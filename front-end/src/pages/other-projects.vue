<script lang="ts" setup>
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useProjectVisibility } from "~/composables/useProjectVisibility";
import { otherProjectCategories, otherProjects } from "~/data/otherProjects";
import { toAnchor } from "~/utils/anchor";
import { useProjectIndexScroll } from "~/utils/projectIndexScroll";

const route = useRoute();
const router = useRouter();
const { errorMessage, hasLoadedVisibility, isLoading, isProjectVisible, loadVisibility } = useProjectVisibility();

const filterLabels = {
	"Research & engineering": "Engineering",
	"Legal & civic tools": "Legal & civic",
	"Software & games": "Software & games",
	"Public web platforms": "Websites",
	"Teaching & curriculum": "Teaching",
	"Devices & field systems": "Devices"
};

const groups = computed(() =>
	otherProjectCategories
		.map(category => ({
			category,
			id: category === "Devices & field systems" ? "product-concepts" : toAnchor(category),
			projects: otherProjects.filter(project => project.category === category && isProjectVisible(project))
		}))
		.filter(group => group.projects.length)
);
const selected = computed(() => groups.value.find(group => group.id === route.query.category));
const visibleGroups = computed(() => (selected.value ? [selected.value] : groups.value));
const total = computed(() => groups.value.reduce((count, group) => count + group.projects.length, 0));
const count = computed(() => selected.value?.projects.length ?? total.value);

function filterBy(category?: string) {
	void router.push({ query: { ...route.query, category } });
}

useProjectIndexScroll(loadVisibility);
</script>

<template>
	<div class="other-projects-page">
		<header class="page-intro">
			<h1>Project index</h1>
		</header>

		<p v-if="isLoading" role="status">Loading projects…</p>
		<div v-else-if="!hasLoadedVisibility" role="alert">
			<p>{{ errorMessage }}</p>
			<button class="button-primary retry-button" type="button" @click="loadVisibility">Try again</button>
		</div>

		<template v-else>
			<nav
				v-if="total"
				id="project-filters"
				aria-label="Filter projects by category"
				class="filters"
				tabindex="-1"
			>
				<button :aria-pressed="!selected" class="filter-button" type="button" @click="filterBy()">
					All ({{ total }})
				</button>
				<button
					v-for="group in groups"
					:key="group.id"
					:aria-pressed="selected?.id === group.id"
					class="filter-button"
					type="button"
					@click="filterBy(group.id)"
				>
					{{ filterLabels[group.category] }} ({{ group.projects.length }})
				</button>
			</nav>

			<p class="result-count" role="status">
				<span :class="{ 'visually-hidden': count > 0 }"
					>{{ count }} {{ count === 1 ? "project" : "projects" }}</span
				>
				<span v-if="count">Status reviewed December 2026</span>
			</p>

			<section v-for="group in visibleGroups" :key="group.id" :aria-labelledby="group.id">
				<h2 :id="group.id" tabindex="-1">{{ group.category }}</h2>
				<article
					v-for="project in group.projects"
					:id="project.slug"
					:key="project.slug"
					class="project-card"
					tabindex="-1"
				>
					<div>
						<h3>{{ project.name }}</h3>
						<p class="timeframe">{{ project.status }} · {{ project.timeframe }}</p>
					</div>
					<div>
						<p>{{ project.summary }}</p>
						<p v-if="project.statusNote" class="status-note">{{ project.statusNote }}</p>
						<div v-if="project.links.length" class="artifact-links">
							<a
								v-for="link in project.links"
								:key="link.href"
								:href="link.href"
								:aria-label="`${link.label}: ${project.name}`"
								>{{ link.label }}</a
							>
						</div>
					</div>
				</article>
				<a class="inline-link filter-link" href="#project-filters">Back to filters</a>
			</section>
		</template>
	</div>
</template>

<style scoped>
.other-projects-page {
	display: grid;
	gap: 1.25rem;
}

.filters {
	display: flex;
	flex-wrap: wrap;
	gap: 0.5rem;
}

.filter-link {
	display: inline-flex;
	align-items: center;
	min-height: 44px;
	font-size: 0.95rem;
}

.filter-button {
	border: 1px solid var(--color-border-strong);
	border-radius: 999px;
	background: transparent;
	color: var(--color-text-muted);
	cursor: pointer;
	font-size: 0.88rem;
	font-weight: 700;
	padding: 0.5rem 0.8rem;
	min-height: 2.75rem;
}

.filter-button[aria-pressed="true"] {
	background: var(--color-accent-strong);
	border-color: var(--color-accent-strong);
	color: var(--color-on-accent);
}

.result-count,
.timeframe,
.status-note {
	color: var(--color-text-muted);
	font-size: 0.95rem;
}

.retry-button,
.timeframe,
.status-note {
	margin-top: 0.4rem;
}

h2 {
	font-size: 1.65rem;
	margin: 0.5rem 0 1rem;
}

.project-card {
	border-top: 1px solid var(--color-border);
	display: grid;
	gap: 1.5rem;
	grid-template-columns: 1fr 1.7fr;
	padding: 1.25rem 0;
}

.project-card h3 {
	font-family: var(--font-body);
	font-size: 1.16rem;
	line-height: 1.3;
}

.artifact-links {
	display: flex;
	flex-wrap: wrap;
	gap: 0.25rem 1rem;
	margin-top: 0.4rem;
}

.artifact-links a {
	color: var(--color-accent);
	font-weight: 650;
	padding: 0.15rem 0;
}

@media (max-width: 720px) {
	.filters {
		gap: 0.375rem;
	}

	.filter-button {
		padding-inline: 0.45rem;
	}

	.project-card {
		grid-template-columns: 1fr;
		gap: 0.6rem;
	}
}
</style>

<route lang="yaml">
meta:
    layout: default
    title: Project Index | Jacob Anderson
    description: Jacob Anderson’s engineering, research, software, teaching, civic and web projects.
    robots: noindex,follow
</route>
