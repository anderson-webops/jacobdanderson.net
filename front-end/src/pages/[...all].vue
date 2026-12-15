<template>
	<header class="page-intro">
		<h1>Page not found</h1>
		<div class="button-row">
			<RouterLink class="button-primary" to="/">Return home</RouterLink>
			<RouterLink class="section-link" to="/projects">Projects</RouterLink>
			<RouterLink class="section-link" to="/classes">Teaching</RouterLink>
			<RouterLink class="section-link" to="/contact">Contact</RouterLink>
		</div>
	</header>
</template>

<route lang="yaml">
meta:
    layout: default
    robots: noindex,follow
    title: Page not found | Jacob Anderson
    description: The requested page could not be found on Jacob Anderson's portfolio site.
</route>
