<script lang="ts" setup>
import { computed, ref } from "vue";
import { useMainStore } from "~/stores";

const store = useMainStore();
const profile = computed(() => store.userProfile);
const emailParts = computed(() => profile.value.email.split("@"));
const copyStatus = ref("");

async function copyEmail() {
	try {
		await navigator.clipboard.writeText(profile.value.email);
		copyStatus.value = "Copied";
	} catch {
		copyStatus.value = "Copy unavailable";
	}
}
</script>

<template>
	<div class="contact-page">
		<header class="page-intro">
			<h1>Contact Jacob</h1>
		</header>
		<section class="contact-card" aria-label="Contact details">
			<a class="email-address" :href="`mailto:${profile.email}`"
				>{{ emailParts[0] }}@<wbr />{{ emailParts[1] }}</a
			>
			<p>{{ profile.location }} · I usually respond within two business days.</p>
			<div class="button-row">
				<button class="button-secondary" type="button" @click="copyEmail">Copy address</button>
				<span class="copy-status" role="status">{{ copyStatus }}</span>
			</div>
		</section>
		<p class="contact-guidance">
			<RouterLink class="section-link" to="/classes">Private lessons and scheduling</RouterLink>
		</p>
		<p class="professional-boundary">
			My patent-related work is performed through Meunier Carlin & Curfman. This personal site is not an offer of
			legal or patent services.
		</p>
	</div>
</template>

<style scoped>
.contact-page {
	display: flex;
	flex-direction: column;
	gap: 2rem;
	max-width: 680px;
}

.contact-card {
	display: flex;
	flex-direction: column;
	align-items: flex-start;
	gap: 0.75rem;
	padding: var(--panel-padding-roomy);
	border: 1px solid var(--color-border);
	border-radius: var(--radius-lg);
	background: var(--color-surface-strong);
	box-shadow: var(--shadow-card);
}

.email-address {
	color: var(--color-accent);
	font-family: var(--font-display);
	font-size: clamp(1.35rem, 4vw, 1.9rem);
	font-weight: 700;
	line-height: 1.25;
	overflow-wrap: anywhere;
	text-decoration: underline;
	text-decoration-thickness: 1px;
	text-underline-offset: 0.2em;
}

.email-address:hover {
	text-decoration-thickness: 2px;
}

.contact-card p {
	color: var(--color-text-muted);
}

.contact-card .button-row {
	align-self: flex-start;
	flex-direction: row;
}

.copy-status {
	color: var(--color-text-subtle);
	font-size: 0.9rem;
}

.contact-guidance,
.professional-boundary {
	color: var(--color-text-muted);
	max-width: var(--text-measure);
}

.professional-boundary {
	padding-top: 1.25rem;
	border-top: 1px solid var(--color-border);
	color: var(--color-text-subtle);
	font-size: 0.9rem;
}

@media (max-width: 520px) {
	.contact-card {
		align-items: stretch;
		padding: 1.25rem 0.85rem;
	}
}
</style>

<route lang="yaml">
meta:
    layout: default
    title: Contact | Jacob Anderson
    description: Email Jacob Anderson about professional connections, engineering and research, or private lessons.
</route>
