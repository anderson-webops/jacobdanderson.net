export type OtherProjectCategory =
	| "Research & engineering"
	| "Legal & civic tools"
	| "Software & games"
	| "Public web platforms"
	| "Teaching & curriculum"
	| "Product concepts";

export interface OtherProjectLink {
	href: string;
	label: string;
}

export interface OtherProject {
	category: OtherProjectCategory;
	defaultVisible: boolean;
	links: OtherProjectLink[];
	name: string;
	slug: string;
	status: string;
	statusNote: string;
	summary: string;
	timeframe: string;
}

export const otherProjectCategories: OtherProjectCategory[] = [
	"Research & engineering",
	"Legal & civic tools",
	"Software & games",
	"Public web platforms",
	"Teaching & curriculum",
	"Product concepts"
];

export const otherProjects: OtherProject[] = [
	{
		slug: "oscre",
		name: "OSCRE Circuit Simulation",
		category: "Research & engineering",
		timeframe: "2024 – 2025",
		status: "Published",
		statusNote: "",
		summary:
			"I co-authored the ISCAS 2025 paper on OSCRE and built Ngspice workflows to simulate radiation effects in analog circuits.",
		links: [
			{ label: "Repository", href: "https://github.com/Jacoba1100254352/OSCRE" },
			{ label: "IEEE paper", href: "https://doi.org/10.1109/ISCAS56072.2025.11043386" }
		],
		defaultVisible: true
	},
	{
		slug: "industrial-drill-monitoring",
		name: "Industrial Drill Monitoring Platform",
		category: "Research & engineering",
		timeframe: "2024",
		status: "Completed",
		statusNote: "",
		summary:
			"I integrated temperature and pressure sensors into a working Bluetooth Low Energy demo for Epiroc’s review.",
		links: [],
		defaultVisible: true
	},
	{
		slug: "glucose-monitoring-research",
		name: "Glucose-Monitoring Research",
		category: "Research & engineering",
		timeframe: "2022 – 2024",
		status: "Completed",
		statusNote: "Research prototype, not a clinical product.",
		summary:
			"I integrated sensors and built MATLAB and Python tools to compare lab measurements from a non-invasive glucose-monitoring prototype.",
		links: [{ label: "Calibration tooling", href: "https://github.com/Jacoba1100254352/Calibration-Programs" }],
		defaultVisible: true
	},
	{
		slug: "graphsketcher-desktop",
		name: "GraphSketcher for Windows and Linux",
		category: "Research & engineering",
		timeframe: "2026 – Present",
		status: "Preview",
		statusNote: "Some original features are unavailable.",
		summary: "I rebuilt a graph-drawing app for Windows and Linux with a shared C# core and Avalonia interface.",
		links: [
			{ label: "Windows", href: "https://github.com/Jacoba1100254352/GraphSketcher.Windows" },
			{ label: "Linux", href: "https://github.com/Jacoba1100254352/GraphSketcher.Linux" }
		],
		defaultVisible: true
	},
	{
		slug: "pysynth-unified",
		name: "PySynth Unified",
		category: "Research & engineering",
		timeframe: "2025 – Present",
		status: "Maintained",
		statusNote: "",
		summary: "I unified Python sound engines in a package that turns MIDI and ABC notation into audio.",
		links: [{ label: "Repository", href: "https://github.com/Jacoba1100254352/PySynth-Unified" }],
		defaultVisible: true
	},
	{
		slug: "ecen-427-http-modules",
		name: "Apache HTTP Security Modules",
		category: "Research & engineering",
		timeframe: "2025",
		status: "Completed",
		statusNote: "",
		summary:
			"I wrote two Apache modules in C to set HTTP headers and log request characteristics for a computer security course.",
		links: [],
		defaultVisible: true
	},
	{
		slug: "ece-6100-course-companion",
		name: "Computer Architecture Course Companion",
		category: "Research & engineering",
		timeframe: "2026",
		status: "Draft",
		statusNote: "",
		summary: "I wrote a study guide in LaTeX for Georgia Tech’s advanced computer architecture course.",
		links: [{ label: "Repository", href: "https://github.com/Jacoba1100254352/ECE-6100-textbook" }],
		defaultVisible: true
	},
	{
		slug: "scopecraft",
		name: "ScopeCraft",
		category: "Legal & civic tools",
		timeframe: "2026 – Present",
		status: "Live",
		statusNote: "Educational practice, not legal advice.",
		summary:
			"I built a game where learners draft patent claims, respond to examination and test how easily a design could sidestep a claim.",
		links: [
			{ label: "Open ScopeCraft", href: "https://patentpractice.jacobdanderson.net" },
			{ label: "Repository", href: "https://github.com/Jacoba1100254352/patentpractice.jacobdanderson.net" }
		],
		defaultVisible: true
	},
	{
		slug: "civ-pro-trial-ready",
		name: "Civ Pro: Trial Ready",
		category: "Legal & civic tools",
		timeframe: "2026",
		status: "Prototype",
		statusNote: "",
		summary: "I built a Civil Procedure card game with guided play, doctrine checks and printable classroom cards.",
		links: [
			{ label: "Play", href: "https://civpro.jacobdanderson.net/" },
			{ label: "Repository", href: "https://github.com/anderson-webops/civpro.jacobdanderson.net" }
		],
		defaultVisible: true
	},
	{
		slug: "congress-institutional-simulator",
		name: "Congress Institutional Simulator",
		category: "Legal & civic tools",
		timeframe: "2026 – Present",
		status: "Active research",
		statusNote: "Synthetic model comparisons, not forecasts of real legislative outcomes.",
		summary: "I built a Java simulator that compares legislative rules under identical starting conditions.",
		links: [
			{
				label: "Repository",
				href: "https://github.com/Jacoba1100254352/congress-institutional-simulator"
			}
		],
		defaultVisible: true
	},
	{
		slug: "constitutional-review-simulator",
		name: "Constitutional Review Simulator",
		category: "Legal & civic tools",
		timeframe: "2026 – Present",
		status: "Active research",
		statusNote: "Comparative research model, not a policy forecast.",
		summary:
			"I modeled how constitutional review systems differ in cost, access, compliance and protection of rights.",
		links: [
			{
				label: "Repository",
				href: "https://github.com/Jacoba1100254352/constitutional-review-simulator"
			}
		],
		defaultVisible: true
	},
	{
		slug: "lobby-capture-simulator",
		name: "Lobby Capture Simulator",
		category: "Legal & civic tools",
		timeframe: "2026 – Present",
		status: "Active research",
		statusNote: "Research model; results depend on its assumptions and validation.",
		summary:
			"I modeled how changes to lobbying and campaign finance rules affect legislative and regulatory decisions.",
		links: [{ label: "Repository", href: "https://github.com/Jacoba1100254352/lobby-capture-simulator" }],
		defaultVisible: true
	},
	{
		slug: "ballot-clarity",
		name: "Ballot Clarity",
		category: "Legal & civic tools",
		timeframe: "2026 – Present",
		status: "Live",
		statusNote: "Fulton County is the first reviewed launch jurisdiction.",
		summary:
			"I built an address lookup for representatives and official election resources, with local guides that cite their sources.",
		links: [
			{ label: "Live site", href: "https://ballotclarity.org" },
			{ label: "Repository", href: "https://github.com/anderson-webops/ballotclarity.org" }
		],
		defaultVisible: true
	},
	{
		slug: "is-there-consensus",
		name: "Is There Consensus?",
		category: "Legal & civic tools",
		timeframe: "2025 – Present",
		status: "Live",
		statusNote: "",
		summary: "I built a site that compares scientific claims with the evidence for consensus or ongoing debate.",
		links: [
			{ label: "Live site", href: "https://isthereconsensus.org" },
			{ label: "Repository", href: "https://github.com/anderson-webops/isthereconsensus.org" }
		],
		defaultVisible: true
	},
	{
		slug: "incan-gold-strategy-tester",
		name: "Incan Gold Strategy Tester",
		category: "Software & games",
		timeframe: "2025 – Present",
		status: "Maintained",
		statusNote: "Comparisons apply to the tested strategies and rules.",
		summary:
			"I ran repeated Java simulations with shared random seeds to compare strategies and confidence intervals across player counts.",
		links: [{ label: "Repository", href: "https://github.com/Jacoba1100254352/Incan-Gold-Strategy-Tester" }],
		defaultVisible: true
	},
	{
		slug: "zilch-game-family",
		name: "Zilch Dice Games",
		category: "Software & games",
		timeframe: "2018 – Present",
		status: "Playable",
		statusNote: "",
		summary:
			"I built Java and C++ dice games with configurable rules and a trainer for testing different strategies.",
		links: [
			{ label: "Zilch Basic", href: "https://github.com/Jacoba1100254352/Zilch-Basic" },
			{ label: "Original C++ game", href: "https://github.com/Jacoba1100254352/Zilch" },
			{
				label: "Strategy trainer",
				href: "https://github.com/Jacoba1100254352/Computers_vs_Zilch"
			}
		],
		defaultVisible: true
	},
	{
		slug: "boggle",
		name: "Boggle for macOS",
		category: "Software & games",
		timeframe: "2026",
		status: "Playable",
		statusNote: "",
		summary: "I built a native Swift word game for macOS with automatic word validation.",
		links: [{ label: "Repository", href: "https://github.com/Jacoba1100254352/Boggle" }],
		defaultVisible: true
	},
	{
		slug: "cofoundry",
		name: "CoFoundry",
		category: "Public web platforms",
		timeframe: "2025 – Present",
		status: "Prototype",
		statusNote: "Some workflows use demonstration data.",
		summary:
			"I prototyped a workspace where founders can find collaborators, propose agreements and make team decisions.",
		links: [{ label: "Live prototype", href: "https://cofoundry.jacobdanderson.net" }],
		defaultVisible: true
	},
	{
		slug: "np-service-request",
		name: "North Point Ward Service Board",
		category: "Public web platforms",
		timeframe: "2025 – Present",
		status: "Public beta",
		statusNote: "",
		summary: "I built a neighborhood board for requesting help, lending items and responding to nearby requests.",
		links: [
			{ label: "Live site", href: "https://np-servicerequest.org" },
			{ label: "Repository", href: "https://github.com/anderson-webops/np-servicerequest.org" }
		],
		defaultVisible: true
	},
	{
		slug: "operation-opportunity",
		name: "Operation Opportunity",
		category: "Public web platforms",
		timeframe: "2025 – Present",
		status: "Limited pilot",
		statusNote: "",
		summary: "I built tools for approving volunteer tutors, matching them with students and coordinating lessons.",
		links: [
			{ label: "Project site", href: "https://operationopportunity.jacobdanderson.net" },
			{
				label: "Repository",
				href: "https://github.com/anderson-webops/operationopportunity.jacobdanderson.net"
			}
		],
		defaultVisible: true
	},
	{
		slug: "retroverse",
		name: "Retro Zetro Comics",
		category: "Public web platforms",
		timeframe: "2025 – Present",
		status: "Live",
		statusNote: "",
		summary: "I built a site where the creator can publish stories, characters and artwork from the Retroverse.",
		links: [
			{ label: "Live site", href: "https://retrozetrocomics.com" },
			{ label: "Repository", href: "https://github.com/anderson-webops/retrozetrocomics.com" }
		],
		defaultVisible: true
	},
	{
		slug: "agroindustria-torca",
		name: "Agroindustria Torca",
		category: "Public web platforms",
		timeframe: "2025 – Present",
		status: "Live",
		statusNote: "Online ordering is not enabled.",
		summary: "I built a Spanish-language agricultural catalog with product inquiries through WhatsApp.",
		links: [{ label: "Live site", href: "https://agroindustriatorca.com" }],
		defaultVisible: true
	},
	{
		slug: "marietta-violin",
		name: "Marietta Violin with Carla",
		category: "Public web platforms",
		timeframe: "2025 – Present",
		status: "Live",
		statusNote: "",
		summary: "I built an accessible lesson inquiry form and a studio site the owner can update directly.",
		links: [
			{ label: "Live site", href: "https://mariettaviolinwithcarla.com" },
			{ label: "Repository", href: "https://github.com/anderson-webops/mariettaviolinwithcarla.com" }
		],
		defaultVisible: true
	},
	{
		slug: "the-restoration",
		name: "The Restoration History Site",
		category: "Public web platforms",
		timeframe: "2025 – Present",
		status: "Live",
		statusNote: "",
		summary: "I built a public history site with articles about the Restoration and a contact form.",
		links: [
			{ label: "Live site", href: "https://therestoration.jacobdanderson.net" },
			{
				label: "Repository",
				href: "https://github.com/anderson-webops/therestoration.jacobdanderson.net"
			}
		],
		defaultVisible: true
	},
	{
		slug: "personal-portfolio",
		name: "Jacob Anderson Professional Portfolio",
		category: "Public web platforms",
		timeframe: "2023 – Present",
		status: "Live",
		statusNote: "",
		summary: "I built this Vue portfolio with a printable résumé, project index and media galleries.",
		links: [
			{ label: "Home", href: "https://jacobdanderson.net" },
			{ label: "Repository", href: "https://github.com/anderson-webops/jacobdanderson.net" }
		],
		defaultVisible: true
	},
	{
		slug: "webops-template",
		name: "Web Platform Template",
		category: "Public web platforms",
		timeframe: "2024 – Present",
		status: "Maintained",
		statusNote: "",
		summary: "I created a reusable Nuxt and Express starter with validation scripts and deployment defaults.",
		links: [{ label: "Repository", href: "https://github.com/anderson-webops/vitesse-nuxt-template" }],
		defaultVisible: true
	},
	{
		slug: "classes-with-jacob",
		name: "Classes with Jacob Platform",
		category: "Teaching & curriculum",
		timeframe: "2025 – Present",
		status: "Active",
		statusNote: "",
		summary: "I built a scheduling and course platform for my programming, STEM, math and Spanish lessons.",
		links: [
			{ label: "Teaching site", href: "https://classes.jacobdanderson.net" },
			{ label: "Repository", href: "https://github.com/anderson-webops/classes.jacobdanderson.net" }
		],
		defaultVisible: true
	},
	{
		slug: "instruction-material-library",
		name: "Programming Curriculum Library",
		category: "Teaching & curriculum",
		timeframe: "2025 – Present",
		status: "Active",
		statusNote: "",
		summary:
			"I published programming lessons covering Python, Java, C, C++, web development, security, algorithms, AI and game design.",
		links: [
			{ label: "GitHub organization", href: "https://github.com/instruction-material" },
			{
				label: "Curriculum repository",
				href: "https://github.com/instruction-material/classes.jacobdanderson.net"
			}
		],
		defaultVisible: true
	},
	{
		slug: "avasan-classroom-network",
		name: "Avasan Classroom Network",
		category: "Teaching & curriculum",
		timeframe: "2026 – Present",
		status: "Live",
		statusNote: "",
		summary:
			"I built a browser-based Python editor, games and graphing tools for grade-school computer science and math classes.",
		links: [
			{ label: "Teaching home", href: "https://avasan.org" },
			{ label: "Computer science", href: "https://cs.avasan.org" },
			{ label: "Math", href: "https://math.avasan.org" }
		],
		defaultVisible: true
	},
	{
		slug: "audiot",
		name: "AudioT Technical Operations",
		category: "Product concepts",
		timeframe: "2026 – Present, 2020",
		status: "Active",
		statusNote: "",
		summary:
			"I connected field recording devices to transcription and data synchronization workflows and helped migrate the website.",
		links: [{ label: "AudioT", href: "https://audiot.ai" }],
		defaultVisible: true
	},
	{
		slug: "stride",
		name: "Stride Search-and-Rescue Device Concept",
		category: "Product concepts",
		timeframe: "2025 – 2026",
		status: "Prototype",
		statusNote: "Not a deployed emergency service.",
		summary:
			"I co-founded Stride and led the design of a backcountry device prototype for location reports and emergency alerts.",
		links: [
			{ label: "Project site", href: "https://stridewithus.co" },
			{
				label: "Beacon firmware",
				href: "https://github.com/Jacoba1100254352/iridium-satellite-comm"
			}
		],
		defaultVisible: true
	}
];
