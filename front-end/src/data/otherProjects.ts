export type OtherProjectCategory =
	| "Research & engineering"
	| "Legal & civic tools"
	| "Software & games"
	| "Public web platforms"
	| "Teaching & curriculum"
	| "Devices & field systems";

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
	"Devices & field systems"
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
			"Co-authored the ISCAS 2025 paper and built Ngspice workflows to simulate radiation effects in analog circuits.",
		links: [
			{ label: "IEEE paper", href: "https://doi.org/10.1109/ISCAS56072.2025.11043386" },
			{ label: "Repository", href: "https://github.com/Jacoba1100254352/OSCRE" }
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
			"Integrated temperature and pressure sensors into a working Bluetooth Low Energy demo for Epiroc’s review.",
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
			"Integrated sensors and built MATLAB and Python tools to compare lab measurements from a non-invasive glucose-monitoring prototype.",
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
		summary: "Rebuilt the graph editor for Windows and Linux with a shared C# core and an Avalonia interface.",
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
		summary: "Combined Python sound engines in a package that converts MIDI and ABC notation to audio.",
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
			"Wrote two Apache modules in C for a security course to set HTTP headers and log request characteristics.",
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
		summary: "Wrote a LaTeX study guide for Georgia Tech’s advanced computer architecture course.",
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
		summary: "Players draft patent claims, respond to examination and test ways to design around a claim.",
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
		summary:
			"Designed a civil procedure card game with guided play, doctrine checks and printable classroom cards.",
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
		summary: "Compared legislative rules under identical starting conditions in a Java simulator.",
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
			"Modeled how constitutional review systems differ in cost, access, compliance and protection of rights.",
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
		summary: "Modeled how lobbying and campaign finance rules affect legislative and regulatory decisions.",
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
		summary: "Find representatives and official election resources by address, with sources for each local guide.",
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
		summary: "Compared scientific claims with the evidence for consensus or ongoing debate.",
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
			"Ran Java simulations with shared random seeds to compare strategies and confidence intervals across player counts.",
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
		summary: "Developed Java and C++ dice games with configurable rules and a strategy trainer.",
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
		summary: "Created a native Swift word game for macOS with automatic word validation.",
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
			"Prototyped a workspace for founders to find collaborators, propose agreements and make team decisions.",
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
		summary: "Neighbors can request help, lend items and respond to nearby requests.",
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
		summary: "Built tools to approve volunteer tutors, match them with students and coordinate lessons.",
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
		summary: "Created publishing tools for the artist’s Retroverse stories, characters and artwork.",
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
		summary: "Designed a Spanish-language agricultural catalog with product inquiries through WhatsApp.",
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
		summary: "Built a studio site the owner can update directly, with an accessible lesson inquiry form.",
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
		summary: "Published a history site with articles about the Restoration and a contact form.",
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
		summary: "Developed this Vue portfolio with a printable résumé, project index and media galleries.",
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
		summary: "Created a reusable Nuxt and Express starter with validation scripts and deployment defaults.",
		links: [{ label: "Repository", href: "https://github.com/anderson-webops/vitesse-nuxt-template" }],
		defaultVisible: true
	},
	{
		slug: "classes-with-jacob",
		name: "Classes with Jacob Platform",
		category: "Teaching & curriculum",
		timeframe: "2025 – Present",
		status: "Live",
		statusNote: "",
		summary: "Combined scheduling and coursework for private programming, STEM, math and Spanish lessons.",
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
		status: "Live",
		statusNote: "",
		summary:
			"Published lessons in Python, Java, C, C++, web development, security, algorithms, AI and game design.",
		links: [
			{
				label: "Curriculum repository",
				href: "https://github.com/instruction-material/classes.jacobdanderson.net"
			},
			{ label: "GitHub organization", href: "https://github.com/instruction-material" }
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
			"Built a browser-based Python editor, games and graphing tools for grade-school computer science and math classes.",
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
		category: "Devices & field systems",
		timeframe: "2026 – Present, 2020",
		status: "Active",
		statusNote: "",
		summary:
			"Connected field recorders to transcription and data synchronization workflows and helped migrate the website.",
		links: [{ label: "AudioT", href: "https://audiot.ai" }],
		defaultVisible: true
	},
	{
		slug: "stride",
		name: "Stride Search-and-Rescue Device Concept",
		category: "Devices & field systems",
		timeframe: "2025 – 2026",
		status: "Prototype",
		statusNote: "Not a deployed emergency service.",
		summary:
			"Co-founded Stride and led the design of a backcountry device prototype for location reports and emergency alerts.",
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
