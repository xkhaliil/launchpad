import type { ExperienceLevel, SkillCategory } from "./types";
import { fold } from "./places";

/*
 * The roles students aim for, for the target-role field: what each is also
 * called (so "SRE" or "QA" find it), the skills it usually asks for (named
 * as lib/core/keywords.ts spells them, so ATS matching counts them), and
 * what the work is about, for headline suggestions. Suggestions only: the
 * student picks what is true for them.
 */

export type RoleGroup =
  | "Software"
  | "Data & AI"
  | "Cloud & infrastructure"
  | "Security"
  | "Product & other";

export type Role = {
  title: string;
  group: RoleGroup;
  aliases: string[];
  skills: string[];
  /** Fits "… interested in <focus>". */
  focus: string;
};

export const ROLES: Role[] = [
  {
    title: "Software engineer",
    group: "Software",
    aliases: ["software developer", "programmer", "swe", "developer", "sde"],
    skills: [
      "Java",
      "Python",
      "TypeScript",
      "SQL",
      "Git",
      "Data structures",
      "System design",
      "REST API",
      "Docker",
      "Unit testing",
      "CI/CD",
      "Agile",
    ],
    focus: "building reliable, well-tested software",
  },
  {
    title: "Backend developer",
    group: "Software",
    aliases: [
      "backend engineer",
      "back-end developer",
      "api developer",
      "server developer",
    ],
    skills: [
      "Go",
      "Java",
      "Python",
      "Node.js",
      "PostgreSQL",
      "Redis",
      "REST API",
      "GraphQL",
      "Docker",
      "Kubernetes",
      "Microservices",
      "AWS",
      "Unit testing",
      "Git",
    ],
    focus: "APIs, databases and cloud services",
  },
  {
    title: "Frontend developer",
    group: "Software",
    aliases: [
      "front-end developer",
      "frontend engineer",
      "ui developer",
      "react developer",
    ],
    skills: [
      "JavaScript",
      "TypeScript",
      "React",
      "Next.js",
      "HTML",
      "CSS",
      "Tailwind CSS",
      "Vue",
      "Jest",
      "Playwright",
      "Figma",
      "Git",
    ],
    focus: "fast, accessible web interfaces",
  },
  {
    title: "Full-stack developer",
    group: "Software",
    aliases: ["fullstack developer", "full stack engineer", "mern developer"],
    skills: [
      "TypeScript",
      "JavaScript",
      "React",
      "Next.js",
      "Node.js",
      "Express",
      "PostgreSQL",
      "MongoDB",
      "REST API",
      "Docker",
      "Tailwind CSS",
      "Git",
    ],
    focus: "web products from the database to the interface",
  },
  {
    title: "Web developer",
    group: "Software",
    aliases: ["website developer", "wordpress developer", "php developer"],
    skills: [
      "HTML",
      "CSS",
      "JavaScript",
      "PHP",
      "React",
      "WordPress",
      "MySQL",
      "Git",
    ],
    focus: "websites and web applications",
  },
  {
    title: "Mobile developer",
    group: "Software",
    aliases: ["app developer", "react native developer", "flutter developer"],
    skills: [
      "Kotlin",
      "Swift",
      "React Native",
      "Flutter",
      "Dart",
      "Firebase",
      "REST API",
      "Git",
      "Unit testing",
    ],
    focus: "mobile apps people enjoy using",
  },
  {
    title: "iOS developer",
    group: "Software",
    aliases: ["ios engineer", "swift developer", "apple developer"],
    skills: [
      "Swift",
      "SwiftUI",
      "Xcode",
      "Objective-C",
      "Core Data",
      "REST API",
      "Git",
      "Unit testing",
    ],
    focus: "iPhone and iPad apps",
  },
  {
    title: "Android developer",
    group: "Software",
    aliases: ["android engineer", "kotlin developer"],
    skills: [
      "Kotlin",
      "Java",
      "Jetpack Compose",
      "Android SDK",
      "Firebase",
      "REST API",
      "Git",
      "Unit testing",
    ],
    focus: "Android apps",
  },
  {
    title: "Game developer",
    group: "Software",
    aliases: [
      "game programmer",
      "unity developer",
      "unreal developer",
      "gameplay programmer",
    ],
    skills: ["C#", "C++", "Unity", "Unreal Engine", "OpenGL", "Blender", "Git"],
    focus: "games and interactive experiences",
  },
  {
    title: "Embedded software engineer",
    group: "Software",
    aliases: [
      "firmware engineer",
      "embedded systems engineer",
      "iot developer",
    ],
    skills: [
      "C",
      "C++",
      "Rust",
      "RTOS",
      "Linux",
      "Python",
      "Arduino",
      "Raspberry Pi",
      "Git",
    ],
    focus: "software that runs close to the hardware",
  },
  {
    title: "QA automation engineer",
    group: "Software",
    aliases: [
      "test engineer",
      "qa engineer",
      "sdet",
      "software tester",
      "quality assurance",
    ],
    skills: [
      "Selenium",
      "Cypress",
      "Playwright",
      "Jest",
      "Python",
      "Java",
      "JavaScript",
      "CI/CD",
      "Jira",
      "TDD",
    ],
    focus: "test automation and software quality",
  },
  {
    title: "Data engineer",
    group: "Data & AI",
    aliases: ["etl developer", "big data engineer", "data platform engineer"],
    skills: [
      "Python",
      "SQL",
      "Spark",
      "Airflow",
      "dbt",
      "Kafka",
      "Snowflake",
      "BigQuery",
      "PostgreSQL",
      "Docker",
      "AWS",
      "Git",
    ],
    focus: "data pipelines and data platforms",
  },
  {
    title: "Data scientist",
    group: "Data & AI",
    aliases: ["data science"],
    skills: [
      "Python",
      "SQL",
      "Pandas",
      "NumPy",
      "scikit-learn",
      "Machine learning",
      "Statistics",
      "TensorFlow",
      "PyTorch",
      "Jupyter",
      "Data analysis",
    ],
    focus: "models that turn data into decisions",
  },
  {
    title: "Data analyst",
    group: "Data & AI",
    aliases: ["business analyst", "analytics", "reporting analyst"],
    skills: [
      "SQL",
      "Excel",
      "Python",
      "Pandas",
      "Tableau",
      "Power BI",
      "Statistics",
      "Data analysis",
    ],
    focus: "analysis and dashboards that answer business questions",
  },
  {
    title: "Machine learning engineer",
    group: "Data & AI",
    aliases: ["ml engineer", "mle", "deep learning engineer", "mlops"],
    skills: [
      "Python",
      "PyTorch",
      "TensorFlow",
      "scikit-learn",
      "Machine learning",
      "Docker",
      "Kubernetes",
      "SQL",
      "AWS",
      "Git",
    ],
    focus: "putting machine learning models into production",
  },
  {
    title: "AI engineer",
    group: "Data & AI",
    aliases: [
      "llm engineer",
      "generative ai engineer",
      "genai",
      "prompt engineer",
    ],
    skills: [
      "Python",
      "LLM",
      "NLP",
      "PyTorch",
      "FastAPI",
      "REST API",
      "Docker",
      "Vector databases",
    ],
    focus: "products built on large language models",
  },
  {
    title: "Business intelligence developer",
    group: "Data & AI",
    aliases: ["bi developer", "bi analyst", "bi engineer"],
    skills: [
      "SQL",
      "Power BI",
      "Tableau",
      "Excel",
      "Data analysis",
      "Snowflake",
      "dbt",
    ],
    focus: "reporting and business intelligence",
  },
  {
    title: "Computer vision engineer",
    group: "Data & AI",
    aliases: ["image processing engineer", "vision engineer"],
    skills: [
      "Python",
      "OpenCV",
      "PyTorch",
      "TensorFlow",
      "Computer vision",
      "C++",
      "Docker",
    ],
    focus: "systems that understand images and video",
  },
  {
    title: "DevOps engineer",
    group: "Cloud & infrastructure",
    aliases: ["devops", "release engineer", "build engineer"],
    skills: [
      "Docker",
      "Kubernetes",
      "Terraform",
      "CI/CD",
      "GitHub Actions",
      "Jenkins",
      "AWS",
      "Linux",
      "Bash",
      "Ansible",
      "Prometheus",
      "Grafana",
    ],
    focus: "automation, CI/CD and reliable deployments",
  },
  {
    title: "Cloud engineer",
    group: "Cloud & infrastructure",
    aliases: [
      "aws engineer",
      "azure engineer",
      "cloud architect",
      "gcp engineer",
    ],
    skills: [
      "AWS",
      "Azure",
      "GCP",
      "Terraform",
      "Docker",
      "Kubernetes",
      "Linux",
      "Networking",
      "Python",
      "CI/CD",
    ],
    focus: "cloud infrastructure",
  },
  {
    title: "Site reliability engineer",
    group: "Cloud & infrastructure",
    aliases: ["sre", "reliability engineer", "production engineer"],
    skills: [
      "Linux",
      "Kubernetes",
      "Prometheus",
      "Grafana",
      "Terraform",
      "Go",
      "Python",
      "Bash",
      "AWS",
      "Distributed systems",
    ],
    focus: "keeping systems fast and available",
  },
  {
    title: "Platform engineer",
    group: "Cloud & infrastructure",
    aliases: ["infrastructure engineer", "internal platform"],
    skills: [
      "Kubernetes",
      "Terraform",
      "Go",
      "Docker",
      "CI/CD",
      "AWS",
      "Linux",
      "Observability",
    ],
    focus: "the platforms other engineers build on",
  },
  {
    title: "Systems administrator",
    group: "Cloud & infrastructure",
    aliases: ["sysadmin", "it administrator", "system administrator"],
    skills: [
      "Linux",
      "Windows Server",
      "Bash",
      "PowerShell",
      "Networking",
      "Active Directory",
      "Virtualization",
      "Ansible",
    ],
    focus: "keeping systems and networks running",
  },
  {
    title: "Network engineer",
    group: "Cloud & infrastructure",
    aliases: ["network administrator", "ccna", "networking"],
    skills: [
      "Networking",
      "TCP/IP",
      "Cisco",
      "Routing and switching",
      "Firewalls",
      "Linux",
      "Python",
      "Wireshark",
    ],
    focus: "networks that stay up and secure",
  },
  {
    title: "Database administrator",
    group: "Cloud & infrastructure",
    aliases: ["dba", "database engineer"],
    skills: [
      "SQL",
      "PostgreSQL",
      "MySQL",
      "Oracle",
      "MongoDB",
      "Linux",
      "Performance tuning",
    ],
    focus: "databases that stay fast and safe",
  },
  {
    title: "Security engineer",
    group: "Security",
    aliases: ["application security engineer", "appsec", "security developer"],
    skills: [
      "Python",
      "Linux",
      "OWASP",
      "Penetration testing",
      "Cryptography",
      "AWS",
      "Docker",
      "Networking",
    ],
    focus: "secure systems and applications",
  },
  {
    title: "Cybersecurity analyst",
    group: "Security",
    aliases: ["soc analyst", "security analyst", "blue team", "cyber security"],
    skills: [
      "SIEM",
      "Splunk",
      "Networking",
      "Linux",
      "Incident response",
      "Wireshark",
      "Python",
      "Threat intelligence",
    ],
    focus: "detecting and responding to threats",
  },
  {
    title: "Penetration tester",
    group: "Security",
    aliases: ["pentester", "ethical hacker", "offensive security", "red team"],
    skills: [
      "Kali Linux",
      "Burp Suite",
      "Metasploit",
      "Nmap",
      "Python",
      "Bash",
      "OWASP",
      "Networking",
    ],
    focus: "finding weaknesses before attackers do",
  },
  {
    title: "Blockchain developer",
    group: "Software",
    aliases: [
      "web3 developer",
      "smart contract developer",
      "solidity developer",
    ],
    skills: [
      "Solidity",
      "Ethereum",
      "JavaScript",
      "TypeScript",
      "Rust",
      "Node.js",
      "Git",
    ],
    focus: "smart contracts and decentralised apps",
  },
  {
    title: "UX/UI designer",
    group: "Product & other",
    aliases: [
      "product designer",
      "ux designer",
      "ui designer",
      "interaction designer",
    ],
    skills: [
      "Figma",
      "User research",
      "Prototyping",
      "Design systems",
      "Accessibility",
      "HTML",
      "CSS",
    ],
    focus: "usable, accessible product design",
  },
  {
    title: "Technical product manager",
    group: "Product & other",
    aliases: [
      "product manager",
      "product owner",
      "pm",
      "associate product manager",
    ],
    skills: [
      "Agile",
      "Scrum",
      "Jira",
      "SQL",
      "Data analysis",
      "Figma",
      "User research",
    ],
    focus: "technical products that solve real problems",
  },
  {
    title: "Solutions engineer",
    group: "Product & other",
    aliases: [
      "sales engineer",
      "pre-sales engineer",
      "technical consultant",
      "solutions architect",
    ],
    skills: ["REST API", "SQL", "Python", "JavaScript", "AWS", "Linux"],
    focus: "helping customers succeed with technical products",
  },
  {
    title: "Technical support engineer",
    group: "Product & other",
    aliases: [
      "support engineer",
      "it support",
      "helpdesk",
      "application support",
    ],
    skills: [
      "Linux",
      "SQL",
      "Networking",
      "Bash",
      "Jira",
      "Windows",
      "REST API",
    ],
    focus: "solving technical problems for customers",
  },
];

/** Shown as one-tap choices before anything is typed. */
export const POPULAR_ROLES = [
  "Software engineer",
  "Backend developer",
  "Frontend developer",
  "Full-stack developer",
  "Data analyst",
  "Data scientist",
  "DevOps engineer",
  "Mobile developer",
  "Cybersecurity analyst",
];

export function roleByTitle(title: string): Role | undefined {
  const key = fold(title.trim());
  return ROLES.find((role) => fold(role.title) === key);
}

/**
 * Roles for what was typed: titles or other names whose words start with
 * it ("data" finds every data role, "sre" the reliability engineer).
 */
export function searchRoles(query: string, limit = 8): Role[] {
  const typed = fold(query.trim());
  if (!typed) return ROLES.slice(0, limit);
  const starts = (text: string) =>
    fold(text).startsWith(typed) ||
    fold(text)
      .split(/[\s/-]+/)
      .some((word) => word.startsWith(typed));
  return ROLES.map((role) => ({
    role,
    rank: fold(role.title).startsWith(typed)
      ? 0
      : starts(role.title)
        ? 1
        : role.aliases.some(starts)
          ? 2
          : -1,
  }))
    .filter((item) => item.rank >= 0)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map((item) => item.role);
}

/**
 * Items of a fixed list with a word starting with what was typed, those
 * that start with it first. Nothing typed: the list as it is.
 */
export function matchStart(list: string[], query: string, limit = 8): string[] {
  const typed = fold(query.trim());
  if (!typed) return list.slice(0, limit);
  return list
    .map((item) => {
      const folded = fold(item);
      return {
        item,
        rank: folded.startsWith(typed)
          ? 0
          : folded.split(/[\s/()'-]+/).some((word) => word.startsWith(typed))
            ? 1
            : -1,
      };
    })
    .filter((hit) => hit.rank >= 0)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map((hit) => hit.item);
}

/* ----------------------------------------------------------- education --- */

export const DEGREES = [
  "Bachelor's degree",
  "Bachelor of Science (BSc)",
  "Bachelor of Engineering (BEng)",
  "Licence",
  "Master's degree",
  "Master of Science (MSc)",
  "Master of Engineering (MEng)",
  "Engineering degree (Diplôme d'ingénieur)",
  "PhD",
  "Associate degree",
  "Higher National Diploma (HND)",
  "Bootcamp certificate",
];

export const FIELDS_OF_STUDY = [
  "Computer Science",
  "Software Engineering",
  "Computer Engineering",
  "Information Technology",
  "Information Systems",
  "Data Science",
  "Artificial Intelligence",
  "Cybersecurity",
  "Network Engineering",
  "Embedded Systems",
  "Electrical Engineering",
  "Electronics and Telecommunications",
  "Mathematics",
  "Applied Mathematics",
  "Statistics",
  "Physics",
  "Business Informatics",
  "Human-Computer Interaction",
  "Game Development",
];

/* -------------------------------------------------------------- skills --- */

const CATEGORIES: Record<Exclude<SkillCategory, "other">, string[]> = {
  language: [
    "Go",
    "Python",
    "TypeScript",
    "JavaScript",
    "Java",
    "C",
    "C++",
    "C#",
    "Rust",
    "Kotlin",
    "Swift",
    "Scala",
    "Elixir",
    "PHP",
    "Ruby",
    "Dart",
    "R",
    "SQL",
    "Bash",
    "PowerShell",
    "Solidity",
    "Objective-C",
    "HTML",
    "CSS",
  ],
  framework: [
    "React",
    "Next.js",
    "Node.js",
    "Vue",
    "Angular",
    "Svelte",
    "Express",
    "Django",
    "Flask",
    "FastAPI",
    "Spring Boot",
    ".NET",
    "Ruby on Rails",
    "Laravel",
    "Tailwind CSS",
    "React Native",
    "Flutter",
    "SwiftUI",
    "Jetpack Compose",
    "Pandas",
    "NumPy",
    "TensorFlow",
    "PyTorch",
    "scikit-learn",
    "Spark",
    "OpenCV",
  ],
  cloud: ["AWS", "Azure", "GCP", "Firebase", "Vercel", "Supabase"],
  tool: [
    "Git",
    "Docker",
    "Kubernetes",
    "Terraform",
    "Ansible",
    "Jenkins",
    "GitHub Actions",
    "CI/CD",
    "Linux",
    "PostgreSQL",
    "MySQL",
    "MongoDB",
    "Redis",
    "Oracle",
    "Kafka",
    "Airflow",
    "dbt",
    "Snowflake",
    "BigQuery",
    "Tableau",
    "Power BI",
    "Excel",
    "Figma",
    "Jira",
    "Prometheus",
    "Grafana",
    "Jupyter",
    "Xcode",
    "Unity",
    "Unreal Engine",
    "Blender",
    "Splunk",
    "Wireshark",
    "Burp Suite",
    "Metasploit",
    "Nmap",
    "Kali Linux",
    "Selenium",
    "Cypress",
    "Playwright",
    "Jest",
    "Elasticsearch",
    "RabbitMQ",
    "Nginx",
    "WordPress",
    "Arduino",
    "Raspberry Pi",
    "Android SDK",
  ],
};

const CATEGORY_OF = new Map<string, SkillCategory>(
  Object.entries(CATEGORIES).flatMap(([category, names]) =>
    names.map((name) => [fold(name), category as SkillCategory] as const),
  ),
);

/** Where a skill goes on the CV; "other" when it is not a known one. */
export function skillCategory(name: string): SkillCategory {
  return CATEGORY_OF.get(fold(name.trim())) ?? "other";
}

/** Every skill named anywhere above, for the "add your own" suggestions. */
export const KNOWN_SKILLS: string[] = [
  ...new Set([
    ...Object.values(CATEGORIES).flat(),
    ...ROLES.flatMap((role) => role.skills),
  ]),
].sort((a, b) => a.localeCompare(b));

/* ------------------------------------------------------------ headline --- */

const LEVEL_WORD: Record<ExperienceLevel, string> = {
  student: "Final-year student",
  graduate: "Graduate",
  junior: "Junior",
};

/** "Backend developer" → "backend developer"; "iOS developer" stays. */
function lowerFirst(text: string): string {
  return /^[A-Z][a-z]/.test(text)
    ? text[0].toLowerCase() + text.slice(1)
    : text;
}

/**
 * Headlines built from what the student has said: the role, the level,
 * the place and the skills they picked. Nothing else is assumed.
 */
export function headlineSuggestions(input: {
  role: string;
  level: ExperienceLevel;
  location?: string;
  skills?: string[];
}): string[] {
  const role = input.role.trim();
  if (!role) return [];
  const lower = lowerFirst(role);
  const info = roleByTitle(role);
  const place = input.location?.split(",")[0]?.trim() ?? "";
  const skills = (input.skills ?? []).slice(0, 3);
  const list = [
    input.level === "student"
      ? `Final-year student · aspiring ${lower}`
      : `${LEVEL_WORD[input.level]} ${lower}`,
    skills.length >= 2 ? `${role} · ${skills.join(", ")}` : "",
    info ? `${role} interested in ${info.focus}` : "",
    place === "Remote"
      ? `${role} · open to remote roles`
      : place
        ? `${role} · open to roles in ${place}`
        : "",
    input.level === "junior"
      ? `${role} · open to new opportunities`
      : `Aspiring ${lower}`,
  ];
  return [...new Set(list.filter(Boolean))];
}
