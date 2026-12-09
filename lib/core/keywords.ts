/**
 * Keyword extraction and matching for job ads (plan.md, section 6.4).
 * A fixed dictionary for now; the AI layer will add extraction of terms that
 * are not in it.
 */

type Term = { term: string; aliases?: string[]; caseSensitive?: boolean };

export const TERMS: Term[] = [
  { term: "Go", aliases: ["Golang"], caseSensitive: true },
  { term: "Python" },
  { term: "TypeScript" },
  { term: "JavaScript", aliases: ["JS"] },
  { term: "Java" },
  { term: "C++" },
  { term: "C#" },
  { term: "Rust" },
  { term: "React" },
  { term: "Next.js" },
  { term: "Node.js", aliases: ["Node"] },
  { term: "PostgreSQL", aliases: ["Postgres"] },
  { term: "MySQL" },
  { term: "SQL" },
  { term: "MongoDB" },
  { term: "Redis" },
  { term: "Kafka" },
  { term: "GraphQL" },
  { term: "REST API", aliases: ["REST APIs", "RESTful", "REST"] },
  { term: "Docker" },
  { term: "Kubernetes", aliases: ["k8s"] },
  { term: "Terraform" },
  { term: "AWS" },
  { term: "Azure" },
  { term: "GCP", aliases: ["Google Cloud"] },
  { term: "CI/CD", aliases: ["continuous integration", "CI"] },
  { term: "Git" },
  { term: "Linux" },
  { term: "Microservices", aliases: ["microservice"] },
  { term: "Machine learning", aliases: ["ML"] },
  { term: "Supabase" },
  // Web
  { term: "HTML", aliases: ["HTML5"] },
  { term: "CSS", aliases: ["CSS3"] },
  { term: "Tailwind CSS", aliases: ["Tailwind"] },
  { term: "Vue", aliases: ["Vue.js"] },
  { term: "Angular" },
  { term: "Svelte" },
  { term: "Express", aliases: ["Express.js"], caseSensitive: true },
  { term: "Django" },
  { term: "Flask" },
  { term: "FastAPI" },
  { term: "Spring Boot", aliases: ["Spring Framework"] },
  { term: ".NET", aliases: ["dotnet", "ASP.NET"] },
  { term: "Ruby on Rails", aliases: ["Rails"], caseSensitive: true },
  { term: "PHP" },
  { term: "Laravel" },
  { term: "Kotlin" },
  { term: "Swift", caseSensitive: true },
  { term: "Scala" },
  { term: "Elixir" },
  // Data
  { term: "Pandas" },
  { term: "NumPy" },
  { term: "TensorFlow" },
  { term: "PyTorch" },
  { term: "scikit-learn", aliases: ["sklearn"] },
  { term: "Spark", aliases: ["Apache Spark", "PySpark"], caseSensitive: true },
  { term: "Airflow" },
  { term: "dbt", caseSensitive: true },
  { term: "Snowflake", caseSensitive: true },
  { term: "BigQuery" },
  { term: "Tableau" },
  { term: "Power BI", aliases: ["PowerBI"] },
  { term: "Excel", aliases: ["Microsoft Excel"], caseSensitive: true },
  { term: "Data analysis", aliases: ["data analytics"] },
  { term: "Statistics" },
  { term: "NLP", aliases: ["natural language processing"] },
  { term: "Computer vision" },
  { term: "LLM", aliases: ["LLMs", "large language models"] },
  // Infrastructure and tools
  { term: "GitHub Actions" },
  { term: "Jenkins" },
  { term: "Ansible" },
  { term: "Prometheus" },
  { term: "Grafana" },
  { term: "Elasticsearch" },
  { term: "RabbitMQ" },
  { term: "gRPC" },
  { term: "WebSockets", aliases: ["WebSocket"] },
  { term: "OAuth", aliases: ["OAuth2", "OAuth 2.0"] },
  { term: "Nginx" },
  { term: "Bash", aliases: ["shell scripting"] },
  { term: "Firebase" },
  { term: "Vercel" },
  { term: "Figma" },
  { term: "Jira" },
  // Ways of working and testing
  { term: "Agile" },
  { term: "Scrum" },
  { term: "Kanban" },
  { term: "TDD", aliases: ["test-driven development"] },
  { term: "Unit testing", aliases: ["unit tests"] },
  { term: "Jest" },
  { term: "Cypress" },
  { term: "Playwright" },
  { term: "Selenium" },
  { term: "System design" },
  { term: "Distributed systems" },
  { term: "Data structures", aliases: ["algorithms and data structures"] },
];

/**
 * Soft skills an ad may ask for. Reported, never added on the student's
 * behalf: only they can say they have them.
 */
export const SOFT_SKILLS: Term[] = [
  { term: "Communication", aliases: ["communicate", "communicator"] },
  {
    term: "Teamwork",
    aliases: ["team player", "collaboration", "collaborate", "collaborative"],
  },
  { term: "Problem solving", aliases: ["problem-solving", "solve problems"] },
  { term: "Leadership", aliases: ["lead a team", "mentoring"] },
  {
    term: "Ownership",
    aliases: ["take ownership", "autonomous", "independently"],
  },
  {
    term: "Attention to detail",
    aliases: ["detail-oriented", "detail oriented"],
  },
  { term: "Time management", aliases: ["prioritise", "prioritize"] },
  {
    term: "Curiosity",
    aliases: ["eager to learn", "willingness to learn", "curious"],
  },
];

/** Soft skills found in `text`, in list order. */
export function extractSoftSkills(text: string): string[] {
  return SOFT_SKILLS.filter(({ term, aliases = [] }) =>
    [term, ...aliases].some((word) => pattern(word).test(text)),
  ).map(({ term }) => term);
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

function pattern(word: string, caseSensitive?: boolean): RegExp {
  // Not part of a longer word on either side ("SQL" must not match "PostgreSQL").
  return new RegExp(
    `(?<![A-Za-z0-9+#.])${escape(word)}(?![A-Za-z0-9+#])`,
    caseSensitive ? "" : "i",
  );
}

/** Dictionary terms that appear in the text, in dictionary order. */
export function extractKeywords(text: string): string[] {
  return TERMS.filter(({ term, aliases = [], caseSensitive }) =>
    [term, ...aliases].some((word) => pattern(word, caseSensitive).test(text)),
  ).map(({ term }) => term);
}

export type KeywordMatch = {
  matched: string[];
  missing: string[];
  /** Share of the keywords found, 0 to 100. */
  score: number;
};

export function matchKeywords(keywords: string[], text: string): KeywordMatch {
  const found = new Set(extractKeywords(text));
  const matched = keywords.filter((keyword) => found.has(keyword));
  const missing = keywords.filter((keyword) => !found.has(keyword));
  return {
    matched,
    missing,
    score:
      keywords.length === 0
        ? 0
        : Math.round((matched.length / keywords.length) * 100),
  };
}
