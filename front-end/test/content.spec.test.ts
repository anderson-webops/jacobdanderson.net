import { flushPromises, mount } from "@vue/test-utils";
import { createPinia } from "pinia";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import ProjectVisibilityControls from "../src/components/ProjectVisibilityControls.vue";
import About from "../src/pages/about.vue";
import Classes from "../src/pages/classes.vue";
import Contact from "../src/pages/contact.vue";
import Experience from "../src/pages/experience.vue";
import GalleriesAndGames from "../src/pages/extra/index.vue";
import Home from "../src/pages/index.vue";
import OtherProjects from "../src/pages/other-projects.vue";
import Projects from "../src/pages/projects.vue";
import Resume from "../src/pages/resume.vue";

const global = {
	plugins: [createPinia()],
	stubs: { RouterLink: { props: ["to"], template: '<a :href="to"><slot /></a>' } }
};

afterEach(() => vi.unstubAllGlobals());

describe("focused public content", () => {
	it.each([
		["Home", Home, 320],
		["About", About, 250],
		["Experience", Experience, 500],
		["Projects", Projects, 300],
		["Teaching", Classes, 260],
		["Contact", Contact, 115],
		["Résumé", Resume, 760]
	] as const)("keeps %s within its reading budget", (_name, page, budget) => {
		const wrapper = mount(page, { global });
		expect(wrapper.findAll("h1")).toHaveLength(1);
		expect(wrapper.text().split(/\s+/).length).toBeLessThanOrEqual(budget);
		wrapper.unmount();
	});

	it("leads Home with the current role without duplicating the experience list", () => {
		const wrapper = mount(Home, { global });
		expect(wrapper.get("h1").text()).toBe("Patent Technical Specialist");
		expect(wrapper.text()).not.toContain("under attorney supervision");
		expect(wrapper.text()).toContain("Expected May 2027");
		expect(wrapper.text()).not.toContain("Start here");
		expect(wrapper.findAll(".experience-entry")).toHaveLength(0);
		expect(wrapper.find(".glance").exists()).toBe(false);
		expect(wrapper.get(".hero .firm").text()).toContain("Meunier Carlin & Curfman");
		expect(wrapper.findAll(".feature-card h3 a")).toHaveLength(2);
		expect(wrapper.findAll(".feature-card")).toHaveLength(2);
		expect(wrapper.get(".feature-card a").attributes("href")).toBe("/projects#oscre-circuit-simulation");
		wrapper.unmount();
	});

	it("keeps role highlights one click away, with the current role open", () => {
		const wrapper = mount(Experience, { global });
		const disclosures = wrapper.findAll(".experience-entry details");
		expect(disclosures.length).toBeGreaterThan(1);
		expect(wrapper.get(".current-entry details").attributes("open")).toBeDefined();
		expect(disclosures.filter(details => details.attributes("open") !== undefined)).toHaveLength(1);
		expect(wrapper.findAll("summary").every(summary => summary.attributes("tabindex") === "0")).toBe(true);
		const summaries = wrapper.findAll(".entry-summary").map(summary => summary.text());
		expect(summaries).toContainEqual(expect.stringContaining("Co-authored the ISCAS 2025 paper"));
		expect(summaries).toContainEqual(expect.stringContaining("Bluetooth demo for Epiroc"));
		expect(wrapper.get('details a[href="/projects#oscre-circuit-simulation"]').text()).toBe("OSCRE paper and code");
		expect(wrapper.text().match(/Co-authored the ISCAS 2025 paper/g)).toHaveLength(1);
		wrapper.unmount();
	});

	it("keeps About focused on the biography and languages", () => {
		const wrapper = mount(About, { global });
		expect(wrapper.get(".about-aside").text()).toContain("English, Spanish and Portuguese");
		expect(wrapper.find(".about-aside a").exists()).toBe(false);
		expect(wrapper.text()).toContain("Education");
		wrapper.unmount();
	});

	it("leads with the galleries and keeps games separate from strategy guides", () => {
		const wrapper = mount(GalleriesAndGames, { global });
		expect(wrapper.get("h1").text()).toBe("Galleries, music & games");
		expect(wrapper.findAll('nav[aria-label="Galleries and music"] a').map(link => link.attributes("href"))).toEqual(
			["/extra/photos", "/extra/drawings", "/extra/music"]
		);
		expect(wrapper.findAll(".gallery-links img").every(image => image.attributes("alt") === "")).toBe(true);
		expect(wrapper.findAll("h2").map(heading => heading.text())).toEqual(["Games", "Strategy guides"]);
		expect(wrapper.findAll("section a").map(link => link.attributes("href"))).toEqual([
			"https://chess.jacobdanderson.net/",
			"https://zilch.jacobdanderson.net/",
			"https://incangold.jacobdanderson.net/",
			"https://liarsdice.jacobdanderson.net/"
		]);
		wrapper.unmount();
	});

	it("gives each selected project a stable anchor for deep links", () => {
		const wrapper = mount(Projects, { global });
		expect(wrapper.get(".page-intro a").attributes("href")).toBe("/other-projects");
		expect(wrapper.get(".description").text()).toMatch(/co-authored/i);
		expect(wrapper.findAll(".description")[1]!.text()).toContain("Epiroc");
		expect(wrapper.findAll(".artifact-links a").map(link => link.text())).toEqual([
			"IEEE paper",
			"OSCRE code",
			"Calibration code"
		]);
		expect(wrapper.get("#glucose-monitoring-research a").attributes("href")).toBe(
			"https://github.com/Jacoba1100254352/Calibration-Programs"
		);
		for (const card of wrapper.findAll(".project-card")) {
			expect(card.get("summary").text()).toContain(card.get("h2").text());
			expect(card.find("details .description").exists()).toBe(false);
		}
		expect(wrapper.findAll(".project-card").map(card => card.attributes("id"))).toEqual([
			"oscre-circuit-simulation",
			"industrial-drill-monitoring",
			"glucose-monitoring-research",
			"stride-device-concept"
		]);
		wrapper.unmount();
	});

	it("keeps elementary language proficiency separate from working proficiency", () => {
		const wrapper = mount(Resume, { global });
		expect(wrapper.get("[download]").text()).toContain("1 page");
		expect(wrapper.get(".print-link").text()).toBe("Print full CV");
		const jumps = wrapper.findAll(".resume-links a");
		expect(jumps.map(jump => jump.text())).toEqual(["Teaching & leadership", "Education", "Skills"]);
		for (const jump of jumps) expect(wrapper.find(jump.attributes("href")!).exists()).toBe(true);
		const entries = wrapper.findAll(".experience-entry");
		expect(entries.find(entry => entry.text().includes("Stride"))?.text()).toContain("backcountry");
		expect(entries.find(entry => entry.text().includes("Undergraduate Researcher"))?.text()).toContain(
			"non-invasive glucose-monitoring prototype"
		);
		expect(wrapper.get(".publication a").attributes("href")).toBe(
			"https://doi.org/10.1109/ISCAS56072.2025.11043386"
		);
		expect(wrapper.get(".working-languages").text()).toContain("Spanish (professional working)");
		expect(wrapper.get(".working-languages").text()).not.toContain("elementary");
		expect(wrapper.get(".elementary-languages").text()).toBe("French (elementary), Russian (elementary)");
		wrapper.unmount();
	});

	it("retains lesson subjects, consultation, and billing terms", () => {
		const wrapper = mount(Classes, { global });
		for (const phrase of ["math", "Free consultation", "Missed or canceled sessions are not billed"]) {
			expect(wrapper.text()).toContain(phrase);
		}
		expect(wrapper.get(".subjects").text()).toContain("Embedded systems");
		expect(wrapper.get(".section-link").attributes("href")).toBe(
			"https://classes.jacobdanderson.net/#subjects-title"
		);
		wrapper.unmount();
	});

	it("pairs each lesson with its rate and scheduler slot before booking", () => {
		const wrapper = mount(Classes, { global });
		const rates = wrapper.findAll(".price").map(row => row.findAll("dt, dd").map(field => field.text()));
		expect(rates).toEqual([
			["25-minute lesson", "$20", "Book 30 min"],
			["50-minute lesson", "$40", "Book 60 min"]
		]);
		expect(wrapper.get(".booking-note").text()).toContain("10-minute buffer");
		expect(wrapper.text().indexOf("$40")).toBeLessThan(wrapper.text().indexOf("Open scheduler"));
		expect(wrapper.text().indexOf("Request by email")).toBeLessThan(wrapper.text().indexOf("Free consultation"));
		expect(wrapper.get(".button-primary").attributes("href")).toBe("https://scheduler.classes.jacobdanderson.net/");
		const email = new URL(wrapper.get(".button-secondary").attributes("href")!);
		expect(email.pathname).toBe("classes@jacobdanderson.net");
		expect(email.searchParams.get("subject")).toBe("Lesson request");
		expect(email.searchParams.get("body")).toBe("Subject: \r\nLesson length: \r\nGoals: \r\nAvailability: ");
		wrapper.unmount();
	});

	it("keeps email primary and patent-related work bounded on Contact", () => {
		const wrapper = mount(Contact, { global });
		expect(wrapper.findAll('a[href^="mailto:"]')).toHaveLength(1);
		expect(wrapper.get(".email-address").attributes("href")).toBe("mailto:jacob@jacobdanderson.net");
		expect(wrapper.get(".contact-guidance a").attributes("href")).toBe("/classes");
		expect(wrapper.find('a[href^="tel:"]').exists()).toBe(false);
		expect(wrapper.text()).toContain("My patent-related work is performed through Meunier Carlin & Curfman.");
		wrapper.unmount();
	});
});

describe("visibility page states", () => {
	it("keeps cards hidden after a failed load and recovers on retry", async () => {
		vi.stubGlobal(
			"fetch",
			vi
				.fn()
				.mockResolvedValueOnce(new Response("{}", { status: 503 }))
				.mockResolvedValueOnce(new Response(JSON.stringify({ items: [{ slug: "oscre", visible: false }] })))
		);
		const router = createRouter({
			history: createMemoryHistory(),
			routes: [{ path: "/other-projects", component: OtherProjects }]
		});
		await router.push("/other-projects?category=unknown");
		const wrapper = mount(OtherProjects, { global: { plugins: [router] } });
		await flushPromises();
		expect(wrapper.findAll(".project-card")).toHaveLength(0);
		expect(wrapper.get('[role="alert"]').text()).toContain("Please try again");
		await wrapper.get(".retry-button").trigger("click");
		await flushPromises();
		expect(wrapper.findAll(".project-card")).toHaveLength(30);
		expect(wrapper.get("h1").text()).toBe("Project index");
		expect(wrapper.get('[role="status"] .visually-hidden').text()).toBe("30 projects");
		expect(wrapper.findAll(".project-card").some(card => card.text().includes("OSCRE"))).toBe(false);
		expect(wrapper.findAll("section h2")).toHaveLength(6);
		expect(wrapper.findAll('section a[href="#project-filters"]')).toHaveLength(6);
		await wrapper
			.findAll(".filter-button")
			.find(button => button.text() === "Software & games (3)")!
			.trigger("click");
		await flushPromises();
		expect(router.currentRoute.value.query.category).toBe("software-games");
		expect(wrapper.findAll(".project-card")).toHaveLength(3);
		await router.push("/other-projects?category=research-engineering");
		expect(wrapper.findAll(".project-card")).toHaveLength(6);
		expect(wrapper.find("#oscre").exists()).toBe(false);
		router.back();
		await flushPromises();
		expect(wrapper.get("section h2").text()).toBe("Software & games");
		await router.push("/other-projects?category=product-concepts");
		expect(wrapper.get("section h2").text()).toBe("Devices & field systems");
		expect(wrapper.findAll(".project-card")).toHaveLength(2);
		wrapper.unmount();
	});

	it("makes admin save failures recoverable and labels both eye states", async () => {
		vi.stubGlobal(
			"fetch",
			vi
				.fn()
				.mockResolvedValueOnce(new Response('{"items":[]}'))
				.mockRejectedValueOnce(new TypeError("lost response"))
				.mockResolvedValueOnce(new Response('{"items":[{"slug":"oscre","visible":false}]}'))
		);
		const wrapper = mount(ProjectVisibilityControls, { global, props: { adminFetch: fetch } });
		await flushPromises();
		await wrapper.get('button[aria-label="Hide OSCRE Circuit Simulation"]').trigger("click");
		await flushPromises();
		expect(wrapper.get('[role="alert"]').text()).toContain("Couldn’t confirm");
		expect(wrapper.findAll(".visibility-button").every(button => button.attributes("disabled") !== undefined)).toBe(
			true
		);
		await wrapper.get(".retry-button").trigger("click");
		await flushPromises();
		expect(wrapper.get('button[aria-label="Show OSCRE Circuit Simulation"]').attributes("aria-pressed")).toBe(
			"false"
		);
		expect(wrapper.find('[role="alert"]').exists()).toBe(false);
		wrapper.unmount();
	});
});
