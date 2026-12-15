<script lang="ts" setup>
import { computed } from "vue";
import { useMainStore } from "~/stores";

const store = useMainStore();
const profile = computed(() => store.userProfile);
const languageList = new Intl.ListFormat("en-GB");
const workingLanguages = computed(() =>
	profile.value.skills.languagesSpoken
		.filter(item => !item.includes("(elementary)"))
		.map(item => item.replace(/\s*\(.*\)$/, ""))
);
</script>

<template>
	<div class="about-page">
		<section class="about-layout">
			<div class="about-main">
				<header class="page-intro">
					<h1>About Jacob</h1>
					<p>
						At BYU I built sensor systems and simulated how radiation affects circuits. Today I draw on that
						engineering background to help patent attorneys at Meunier Carlin & Curfman understand
						inventions.
					</p>
				</header>
				<div class="about-copy">
					<section aria-labelledby="beyond-heading">
						<h2 id="beyond-heading">Beyond the firm</h2>
						<p>
							I work in technical operations at AudioT and teach private lessons through
							<RouterLink class="inline-link" to="/classes">Classes with Jacob</RouterLink>.
						</p>
					</section>
					<RouterLink class="section-link" to="/extra">Galleries, music &amp; games</RouterLink>
				</div>
			</div>
			<aside class="about-aside" aria-label="Languages">
				<img
					class="portrait-image"
					src="/images/jacob-anderson.jpg"
					alt="Portrait of Jacob Anderson"
					fetchpriority="high"
					height="1200"
					width="1200"
				/>
				<p>I speak {{ languageList.format(workingLanguages) }}.</p>
			</aside>
		</section>
		<EducationComponent compact />
	</div>
</template>

<style scoped>
.about-page {
	container-type: inline-size;
	display: flex;
	flex-direction: column;
	gap: var(--space-section);
}

.about-layout {
	display: grid;
	grid-template-columns: minmax(0, 1fr) minmax(0, 17rem);
	gap: 3.5rem;
	align-items: start;
}

.about-main {
	display: flex;
	flex-direction: column;
	gap: 2.5rem;
	min-width: 0;
}

.about-copy {
	display: flex;
	flex-direction: column;
	gap: 2rem;
}

.about-copy section {
	display: flex;
	flex-direction: column;
	gap: 0.6rem;
}

.about-copy h2 {
	font-size: 1.35rem;
	line-height: 1.3;
}

.about-copy p {
	color: var(--color-text-muted);
	max-width: var(--text-measure);
}

.about-aside {
	position: sticky;
	top: 6rem;
	display: flex;
	flex-direction: column;
	gap: 1.5rem;
}

.portrait-image {
	width: 100%;
	aspect-ratio: 4 / 5;
	height: auto;
	object-fit: cover;
	object-position: center 35%;
	border-radius: var(--radius-xl);
	box-shadow: var(--shadow-soft);
}

.about-aside p {
	color: var(--color-text-muted);
}

@media (max-width: 860px) {
	.about-page {
		gap: 2rem;
	}
}

@container (max-width: 51rem) {
	.about-layout {
		grid-template-columns: minmax(0, 1fr);
	}

	.about-layout,
	.about-main {
		gap: 1.65rem;
	}

	.about-copy {
		gap: 1.4rem;
	}

	.about-aside {
		position: static;
		display: grid;
		grid-template-columns: min(25%, 6rem) minmax(0, 1fr);
		align-items: center;
		gap: 1rem;
	}

	.portrait-image {
		aspect-ratio: 1;
		border-radius: 50%;
	}
}
</style>

<route lang="yaml">
meta:
    layout: default
    title: About | Jacob Anderson
    description: Jacob Anderson's computer engineering background, patent technical work at MCC, research, education, and teaching.
</route>
