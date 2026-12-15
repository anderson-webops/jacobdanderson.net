<script lang="ts" setup>
const subjects = ["Web development", "Game design", "Embedded systems", "Circuits"];
const requestBody = encodeURIComponent("Subject: \r\nLesson length: \r\nGoals: \r\nAvailability: ");
const lessonEmail = `mailto:classes@jacobdanderson.net?subject=Lesson%20request&body=${requestBody}`;
</script>

<template>
	<div class="classes-page">
		<section class="hero">
			<div class="hero-copy">
				<h1>Private lessons</h1>
				<p>Programming, math, science and Spanish for students from grade school through adulthood.</p>
			</div>
			<div class="rate-card">
				<dl class="rates">
					<div class="price">
						<dt>25-minute lesson</dt>
						<dd class="amount">$20</dd>
						<dd class="slot">Book 30 min</dd>
					</div>
					<div class="price">
						<dt>50-minute lesson</dt>
						<dd class="amount">$40</dd>
						<dd class="slot">Book 60 min</dd>
					</div>
				</dl>
				<p class="booking-note">The hour includes a 10-minute buffer if we need to finish up.</p>
				<div class="button-row">
					<a class="button-primary" href="https://scheduler.classes.jacobdanderson.net/">Open scheduler</a>
					<a class="button-secondary" :href="lessonEmail">Request by email</a>
				</div>
				<ul class="rate-terms">
					<li>Free consultation before your first lesson to discuss goals, schedule and fit.</li>
					<li>Pay only for completed lessons. Missed or canceled sessions are not billed.</li>
				</ul>
			</div>
			<div class="lesson-links">
				<ul class="subjects" aria-label="Subjects">
					<li v-for="subject in subjects" :key="subject">{{ subject }}</li>
				</ul>
				<a class="section-link" href="https://classes.jacobdanderson.net/#subjects-title">Explore subjects</a>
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
	container-type: inline-size;
	display: flex;
	flex-direction: column;
	gap: var(--space-section);
}

.hero {
	display: grid;
	grid-template-columns: minmax(0, 1fr);
	gap: 1.5rem 3rem;
	align-items: start;
}

.hero-copy {
	display: flex;
	flex-direction: column;
	gap: 1.1rem;
}

.hero-copy h1 {
	font-size: min(26cqi, clamp(2.3rem, 5vw, 3.25rem));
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
}

.rate-card .button-row {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr));
}

.subjects {
	display: flex;
	flex-wrap: wrap;
	gap: 0.3rem 1.6rem;
	padding-left: 1.2rem;
	list-style: disc;
	color: var(--color-text-muted);
}

@container (min-width: 51rem) {
	.hero {
		grid-template-columns: minmax(0, 1fr) 23rem;
		grid-template-rows: auto 1fr;
	}

	.rate-card {
		grid-column: 2;
		grid-row: 1 / 3;
	}

	.lesson-links {
		justify-items: start;
	}
}

.rate-card {
	container-type: inline-size;
	display: flex;
	flex-direction: column;
	gap: 0.9rem;
	padding: min(var(--panel-padding-roomy), 6cqi);
	border: 1px solid var(--color-border);
	border-radius: var(--radius-lg);
	background: var(--color-surface-strong);
	box-shadow: var(--shadow-card);
}

.rates {
	display: grid;
	gap: 0.9rem;
}

.price {
	display: grid;
	grid-template-columns: minmax(0, 1fr) auto;
	column-gap: 0.6rem;
}

.price dt {
	font-weight: 650;
}

.amount {
	grid-column: 2;
	grid-row: 1 / 3;
	align-self: center;
	font-family: var(--font-display);
	font-size: 2.5rem;
	font-weight: 700;
	font-variant-numeric: tabular-nums;
	line-height: 1;
	color: var(--color-text);
}

.slot,
.booking-note {
	color: var(--color-text-muted);
	text-wrap: balance;
}

@container (max-width: 14rem) {
	.price {
		grid-template-columns: 1fr;
	}

	.amount {
		grid-area: auto;
	}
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
</style>

<route lang="yaml">
meta:
    layout: default
    title: Teaching | Jacob Anderson
    description: Private lessons in programming, STEM, math, and Spanish through Jacob Anderson's independent teaching practice.
</route>
