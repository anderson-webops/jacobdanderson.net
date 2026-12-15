<script lang="ts" setup>
import { computed } from "vue";
import { useMainStore } from "~/stores";
import { toAnchor } from "~/utils/anchor";

defineOptions({ name: "IndexPage" });

const store = useMainStore();
const profile = computed(() => store.userProfile);
const featuredProjects = computed(() => store.featuredProjects);
const currentRole = computed(() => profile.value.experience.find(item => item.category === "patent")!);
</script>

<template>
	<div class="landing">
		<section class="hero">
			<div class="hero-copy">
				<h1>{{ currentRole.title }}</h1>
				<p class="firm">{{ currentRole.organization }} · {{ profile.location }}</p>
				<p class="lede">
					I’m a computer engineer. I help patent attorneys analyze inventions and prepare patent applications.
				</p>
				<div class="button-row">
					<RouterLink class="button-primary" to="/resume">View résumé</RouterLink>
					<RouterLink class="experience-link" to="/experience">Experience</RouterLink>
				</div>
				<p class="degree">Georgia Tech · M.S. in Computer Engineering<br />Expected May 2027</p>
			</div>
			<img
				class="hero-portrait"
				src="/images/jacob-anderson.jpg"
				alt="Portrait of Jacob Anderson"
				fetchpriority="high"
				height="1200"
				width="1200"
			/>
		</section>

		<section class="featured-section" aria-labelledby="projects-heading">
			<div class="section-head">
				<h2 id="projects-heading">Selected work</h2>
				<RouterLink class="section-link" to="/projects">Projects</RouterLink>
			</div>
			<div class="project-grid">
				<article v-for="project in featuredProjects" :key="project.name" class="feature-card">
					<h3>
						<RouterLink class="section-link" :to="`/projects#${toAnchor(project.shortName)}`">
							{{ project.shortName }}
						</RouterLink>
					</h3>
					<p>{{ project.preview }}</p>
				</article>
			</div>
		</section>

		<div class="next-steps">
			<p>I also work in technical operations at AudioT and teach private lessons.</p>
			<RouterLink class="section-link" to="/classes">Teaching</RouterLink>
			<RouterLink class="section-link" to="/contact">Contact</RouterLink>
		</div>
	</div>
</template>

<style scoped>
.landing {
	container-type: inline-size;
	display: flex;
	flex-direction: column;
	gap: var(--space-section);
}

.hero {
	display: grid;
	grid-template-columns: minmax(0, 1fr) minmax(0, 18rem);
	gap: 3rem;
	align-items: center;
}

.hero-copy {
	container-type: inline-size;
	display: flex;
	flex-direction: column;
	gap: 1rem;
	min-width: 0;
}

.hero-copy h1 {
	font-size: min(19cqi, clamp(2.6rem, 6vw, 4.25rem));
	line-height: 1.04;
	max-width: 16ch;
}

.firm {
	color: var(--color-text-muted);
	font-size: 1.1rem;
	font-weight: 550;
}

.lede {
	max-width: 54ch;
	color: var(--color-text-muted);
	font-size: 1.15rem;
	line-height: 1.65;
}

.hero-copy .button-row {
	flex-direction: row;
	align-items: center;
	gap: 1.4rem;
}

.experience-link {
	color: var(--color-accent);
	font-weight: 600;
	padding: 0.6rem 0;
}

.degree {
	color: var(--color-text-muted);
}

.hero-portrait {
	width: 100%;
	height: auto;
	aspect-ratio: 4 / 5;
	object-fit: cover;
	object-position: center 35%;
	border-radius: var(--radius-xl);
	box-shadow: var(--shadow-soft);
}

.featured-section {
	display: flex;
	flex-direction: column;
	gap: 1.5rem;
}

.project-grid {
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	gap: 1.25rem;
}

.feature-card {
	display: grid;
	align-content: start;
	gap: 0.6rem;
}

.feature-card h3 {
	font-size: 1.25rem;
	line-height: 1.3;
}

.feature-card p,
.next-steps p {
	color: var(--color-text-muted);
}

.next-steps {
	display: flex;
	align-items: baseline;
	gap: 0.75rem 1.5rem;
	flex-wrap: wrap;
	border-top: 1px solid var(--color-border);
	padding-top: 1.25rem;
}

@media (max-width: 860px) {
	.landing {
		gap: 2rem;
	}
}

@container (max-width: 51rem) {
	.hero {
		grid-template-columns: minmax(0, 1fr);
		gap: 1.125rem;
	}

	.hero-copy {
		gap: 0.75rem;
	}

	.hero-portrait {
		order: -1;
		width: 5.5rem;
		aspect-ratio: 1;
		border-radius: 50%;
	}

	.project-grid {
		grid-template-columns: 1fr;
	}

	.feature-card + .feature-card {
		border-top: 1px solid var(--color-border);
		padding-top: 1.25rem;
	}

	.featured-section {
		gap: 1rem;
	}
}
</style>

<route lang="yaml">
meta:
    layout: default
    title: Jacob Anderson
    description: Jacob Anderson is a Patent Technical Specialist at Meunier Carlin & Curfman, with a background in computer engineering, research, and teaching.
</route>
