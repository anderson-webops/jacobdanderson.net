<script lang="ts" setup>
const subjects = ["Programming", "Web development", "Game design", "Embedded systems", "Circuits", "Math", "Spanish"];
</script>

<template>
	<div class="classes-page">
		<section class="hero">
			<div class="hero-copy">
				<h1>Private lessons</h1>
				<p>
					One-on-one programming, math, science and Spanish lessons for students from grade school through
					adulthood.
				</p>
			</div>
			<div class="rate-card">
				<p class="price">
					<span class="amount">$40</span>
					<span class="details">per 50-minute lesson</span>
				</p>
				<ul class="rate-terms">
					<li>Free consultation before the first lesson to discuss goals, schedule, and fit.</li>
					<li>Pay only for completed classes. Missed or canceled sessions are not billed.</li>
				</ul>
			</div>
			<div class="lesson-links">
				<div class="button-row">
					<a
						class="button-primary"
						href="mailto:classes@jacobdanderson.net?subject=50-minute%20lesson%20request"
					>
						Request a 50-minute lesson
					</a>
					<a class="button-secondary" href="https://scheduler.classes.jacobdanderson.net/">Open scheduler</a>
				</div>
				<p>Include the subject, your goals and availability in your email.</p>
				<ul class="subjects" aria-label="Subjects">
					<li v-for="subject in subjects" :key="subject">{{ subject }}</li>
				</ul>
				<a class="section-link" href="https://classes.jacobdanderson.net/">Explore subjects</a>
			</div>
		</section>

		<section class="format" aria-labelledby="format-heading">
			<h2 id="format-heading">How lessons work</h2>
			<p>We meet weekly. I give feedback after each lesson and suggest practice when useful.</p>
		</section>
	</div>
</template>

<style scoped>
.classes-page {
	display: flex;
	flex-direction: column;
	gap: var(--space-section);
}

.hero {
	display: grid;
	grid-template-columns: minmax(0, 1fr) minmax(0, 20rem);
	gap: 1.5rem 3rem;
	align-items: start;
}

.hero-copy {
	display: flex;
	flex-direction: column;
	gap: 1.1rem;
}

.hero-copy h1 {
	font-size: clamp(2.3rem, 5vw, 3.25rem);
	line-height: 1.08;
}

.hero-copy > p {
	color: var(--color-text-muted);
	font-size: 1.125rem;
	max-width: 54ch;
}

.lesson-links {
	display: grid;
	gap: 1rem;
	justify-items: start;
}

.lesson-links p {
	color: var(--color-text-muted);
}

.subjects {
	display: flex;
	flex-wrap: wrap;
	gap: 0.3rem 1.6rem;
	padding-left: 1.2rem;
	list-style: disc;
	color: var(--color-text-muted);
}

@media (min-width: 861px) {
	.rate-card {
		grid-column: 2;
		grid-row: 1 / 3;
	}
}

.rate-card {
	display: flex;
	flex-direction: column;
	gap: 0.9rem;
	padding: var(--panel-padding-roomy);
	border: 1px solid var(--color-border);
	border-radius: var(--radius-lg);
	background: var(--color-surface-strong);
	box-shadow: var(--shadow-card);
}

.price {
	display: flex;
	flex-wrap: wrap;
	align-items: baseline;
	gap: 0.3rem 0.6rem;
}

.amount {
	font-family: var(--font-display);
	font-size: clamp(2.8rem, 6vw, 3.5rem);
	font-weight: 700;
	line-height: 1;
	color: var(--color-text);
}

.details {
	color: var(--color-text-muted);
	font-weight: 600;
}

.rate-terms {
	display: flex;
	flex-direction: column;
	gap: 0.6rem;
	margin: 0;
	padding: 0.9rem 0 0;
	border-top: 1px solid var(--color-border);
	color: var(--color-text-muted);
	font-size: 0.95rem;
	list-style: none;
}

.format {
	display: flex;
	flex-direction: column;
	gap: 0.75rem;
	padding: var(--panel-padding-roomy);
	border-radius: var(--radius-lg);
	background: var(--color-surface-accent);
}

.format h2 {
	font-size: 1.45rem;
}

.format p {
	color: var(--color-text-muted);
	max-width: 70ch;
}

@media (max-width: 860px) {
	.lesson-links {
		justify-items: stretch;
	}

	.hero {
		grid-template-columns: 1fr;
	}
}
</style>

<route lang="yaml">
meta:
    layout: default
    title: Teaching | Jacob Anderson
    description: Private lessons in programming, STEM, math, and Spanish through Jacob Anderson's independent teaching practice.
</route>
