import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { profileFacts } from "@/lib/core/ai-facts";
import type { Evidence } from "@/lib/core/github/types";
import { sampleJobAds, sampleProfile } from "@/lib/testing/fixtures";
import { anthropicProvider } from "./anthropic";
import {
  geminiProvider,
  launchpadDescription,
  launchpadProviders,
  openAiProvider,
} from "./chat";
import {
  cleanLetter,
  draftLetter,
  draftRepo,
  readCv,
  readJobAd,
  writeLinkedin,
} from "./writer";

/* No network: fetch is replaced by a script of answers. */

type Answer = { status?: number; content?: string; stop?: string };
type Sent = { url: string; headers: Headers; body: Record<string, unknown> };

let sent: Sent[] = [];

function answers(...script: Answer[]) {
  sent = [];
  const queue = [...script];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      sent.push({
        url,
        headers: new Headers(init?.headers),
        body: JSON.parse(String(init?.body)),
      });
      const next = queue.shift() ?? { status: 500 };
      if (next.status && next.status !== 200) {
        return Response.json(
          { type: "error", error: { type: "error", message: "busy" } },
          { status: next.status },
        );
      }
      // Anthropic's Messages API, or the OpenAI-style one.
      return url.includes("api.anthropic.com")
        ? Response.json({
            id: "msg_test",
            type: "message",
            role: "assistant",
            model: "claude-opus-5-5",
            content: [{ type: "text", text: next.content ?? "" }],
            stop_reason: next.stop ?? "end_turn",
            stop_sequence: null,
            usage: { input_tokens: 10, output_tokens: 10 },
          })
        : Response.json({
            choices: [
              {
                message: { content: next.content ?? "" },
                finish_reason: "stop",
              },
            ],
          });
    }),
  );
}

const LETTER = `Dear hiring team at Helio Payments,

I would like to join Helio Payments as a junior backend engineer. [ADD: one reason this team interests you.] At Northwind Logistics I built the services the role describes, with Go and PostgreSQL, and I ship them with Docker every week.

My strongest evidence is the route planner I built, which shows how I design an API, test it and keep it running for real users. The ad mentions REST APIs and CI/CD, and both are part of how I work on every project.

I am finishing my degree and can start [ADD: start date]. I would be glad to talk about the role.

Kind regards,
Someone Else`;

const helio = sampleJobAds[0];
const helioJob = {
  company: helio.company,
  title: helio.title,
  keywords: ["Go", "PostgreSQL"],
  text: helio.text,
};

const saved = { ...process.env };
beforeEach(() => {
  delete process.env.GROQ_API_KEY;
  delete process.env.CLOUDFLARE_ACCOUNT_ID;
  delete process.env.CLOUDFLARE_AI_TOKEN;
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  process.env = { ...saved };
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const groqOnly = () => {
  process.env.GROQ_API_KEY = "gsk_test";
  return launchpadProviders();
};
const bothFree = () => {
  process.env.GROQ_API_KEY = "gsk_test";
  process.env.CLOUDFLARE_ACCOUNT_ID = "acct";
  process.env.CLOUDFLARE_AI_TOKEN = "cf_test";
  return launchpadProviders();
};

describe("AI writer with Launchpad's free AI", () => {
  it("uses the templates when no provider is set up", async () => {
    answers();
    const result = await draftLetter(sampleProfile, undefined, []);
    expect(result.source).toBe("Templates");
    expect(result.fellBack).toBe(false);
    expect(result.value).toContain("[ADD: company]");
    expect(sent).toHaveLength(0);
    expect(launchpadDescription()).toBeNull();
  });

  it("tries Groq first, then Cloudflare when Groq is over its limits", async () => {
    const providers = bothFree();
    expect(launchpadDescription()).toBe("Groq, then Cloudflare Workers AI");
    answers({ status: 429 }, { content: LETTER });
    const result = await draftLetter(sampleProfile, helioJob, providers);
    expect(result.fellBack).toBe(false);
    expect(result.source).toBe(
      "Cloudflare Workers AI · @cf/openai/gpt-oss-120b",
    );
    expect(sent.map((call) => new URL(call.url).host)).toEqual([
      "api.groq.com",
      "api.cloudflare.com",
    ]);
    expect(sent[0].body).toMatchObject({
      model: "openai/gpt-oss-120b",
      reasoning_effort: "low",
    });
    expect(sent[1].body.max_tokens).toBeGreaterThan(256);
    // The app signs with the student's name, not the model's.
    expect(result.value).not.toContain("Someone Else");
    expect(
      result.value.endsWith(`Kind regards,\n${sampleProfile.fullName}`),
    ).toBe(true);
  });

  it("never sends contact details", async () => {
    const providers = groqOnly();
    answers({ content: LETTER });
    await draftLetter(sampleProfile, undefined, providers);
    const prompt = JSON.stringify(sent[0].body);
    expect(prompt).not.toContain(sampleProfile.email);
    expect(prompt).not.toContain(sampleProfile.phone);
    expect(prompt).not.toContain(sampleProfile.fullName);
  });

  it("asks again when a draft invents a number, then gives up on it", async () => {
    const providers = groqOnly();
    const invented = LETTER.replace("every week", "for 25,000 users");
    answers({ content: invented }, { content: invented });
    const result = await draftLetter(sampleProfile, undefined, providers);
    expect(sent).toHaveLength(2);
    expect(JSON.stringify(sent[1].body)).toContain("25000");
    expect(result.fellBack).toBe(true);
    expect(result.source).toBe("Templates");
  });

  it("keeps a clean second try", async () => {
    const providers = groqOnly();
    answers(
      { content: LETTER.replace("every week", "for 25,000 users") },
      { content: LETTER },
    );
    const result = await draftLetter(sampleProfile, undefined, providers);
    expect(result.fellBack).toBe(false);
    expect(result.value).not.toContain("25,000");
  });

  it("falls back to templates when every provider fails", async () => {
    const providers = bothFree();
    answers({ status: 500 }, { status: 401 });
    const result = await draftLetter(sampleProfile, undefined, providers);
    expect(result.fellBack).toBe(true);
    expect(result.source).toBe("Templates");
  });

  it("only keeps a company and title the ad actually states", async () => {
    const providers = groqOnly();
    answers({
      content:
        '```json\n{"company": "Helio Payments", "title": "Junior Backend Engineer"}\n```',
    });
    expect((await readJobAd(helio.text, providers)).value).toEqual({
      company: "Helio Payments",
      title: "Junior Backend Engineer",
    });
    expect(sent[0].body).toMatchObject({
      model: "openai/gpt-oss-20b",
      response_format: { type: "json_object" },
    });

    answers({ content: '{"company": "Stripe", "title": null}' });
    const guessed = await readJobAd(helio.text, providers);
    // "Stripe" is not in the ad: the templates' reading wins.
    expect(guessed.value.company).toBe("Helio Payments");
    expect(guessed.value.title).toBe("Junior Backend Engineer");
  });

  it("writes LinkedIn texts, keeping the role titles from the profile", async () => {
    const providers = groqOnly();
    answers({
      content: JSON.stringify({
        headline: "Backend developer | Go | PostgreSQL",
        about:
          "I build backend services.\n\n[ADD: preferred locations or remote]",
        experience: sampleProfile.experiences.map(
          (item) => `• ${item.bullets[0]}`,
        ),
      }),
    });
    const texts = await writeLinkedin(sampleProfile, providers);
    expect(texts.headline).toBe("Backend developer | Go | PostgreSQL");
    expect(texts.experience[0].title).toBe(
      `${sampleProfile.experiences[0].title}, ${sampleProfile.experiences[0].company}`,
    );
    expect(texts.source).toBe("Groq · openai/gpt-oss-120b");
    expect(texts.fingerprint).toMatch(/^[0-9a-f]{8}$/);
  });

  it("drafts a repo from JSON and adds the profile's live URL", async () => {
    const providers = groqOnly();
    const evidence = {
      repo: {
        owner: "ada",
        name: "route-planner",
        defaultBranch: "main",
        stars: 0,
        pushedAt: null,
        description: "",
        topics: [],
        homepage: null,
        license: null,
      },
      languages: { TypeScript: 100 },
      manifests: [],
      tree: ["package.json", "src/index.ts"],
      treeTruncated: false,
      entrypoints: [],
      commitMessages: [],
      existingReadme: null,
      profileProject: {
        name: "route-planner",
        description: "Plans delivery routes.",
        bullets: [],
        liveUrl: "https://routes.example.com",
      },
    } as unknown as Evidence;
    answers({
      content: JSON.stringify({
        description: "Web app that plans delivery routes",
        topics: ["typescript", "routing", "web-app"],
        readme: "# Route planner\n\nPlans delivery routes.",
        confidence: "medium",
        reasoning: "Based on src/index.ts.",
        unknowns: [],
      }),
    });
    const draft = await draftRepo(evidence, undefined, providers);
    expect(draft.fellBack).toBe(false);
    expect(draft.value.homepage).toBe("https://routes.example.com");
    expect(draft.value.topics).toContain("routing");

    // Keeping the README: the model is told so, and its README is dropped.
    answers({
      content: JSON.stringify({
        description: "Web app that plans delivery routes",
        topics: ["typescript", "routing", "web-app"],
        readme: "# Route planner\n\nPlans delivery routes.",
        confidence: "medium",
        reasoning: "Based on src/index.ts.",
        unknowns: [],
      }),
    });
    const kept = await draftRepo(evidence, undefined, providers, undefined, {
      keepReadme: true,
    });
    expect(kept.value.readme).toBe("");
    expect(kept.value.description).toBe("Web app that plans delivery routes");
    expect(JSON.stringify(sent.at(-1)?.body)).toContain("The README stays");
  });

  it("removes a model's sign-off and fences from a letter", () => {
    expect(cleanLetter("```\nHello.\n\nBest regards,\nX\n```")).toBe("Hello.");
    expect(profileFacts(sampleProfile)).not.toContain("Kind regards");
  });
});

describe("AI writer with the student's own key", () => {
  it("calls OpenAI with its key, the chosen model and no temperature", async () => {
    answers({ content: LETTER });
    const result = await draftLetter(sampleProfile, helioJob, [
      openAiProvider("sk-student-test", "gpt-6.2-sol"),
    ]);
    expect(result.source).toBe("OpenAI · gpt-6.2-sol");
    expect(sent[0].url).toBe("https://api.openai.com/v1/chat/completions");
    expect(sent[0].headers.get("authorization")).toBe("Bearer sk-student-test");
    expect(sent[0].body).toMatchObject({
      model: "gpt-6.2-sol",
      reasoning_effort: "medium",
    });
    expect(sent[0].body).not.toHaveProperty("temperature");
  });

  it("calls Gemini through Google's OpenAI-style endpoint", async () => {
    answers({ content: '{"company": "Helio Payments", "title": null}' });
    const result = await readJobAd(helio.text, [
      geminiProvider("AIza-student-test", "gemini-4-hydrogen"),
    ]);
    expect(result.source).toBe("Gemini · gemini-4-hydrogen");
    expect(sent[0].url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    );
    expect(sent[0].body).toMatchObject({
      model: "gemini-4-hydrogen",
      reasoning_effort: "low",
    });
  });

  it("calls Claude through Anthropic's SDK, with structured output and fallback", async () => {
    answers({
      content: '{"company":"Helio Payments","title":"Junior Backend Engineer"}',
    });
    const result = await readJobAd(helio.text, [
      anthropicProvider("sk-ant-student-test", "claude-opus-5-5"),
    ]);
    expect(result.fellBack).toBe(false);
    expect(result.source).toBe("Claude · claude-opus-5-5");
    expect(result.value.company).toBe("Helio Payments");

    const call = sent[0];
    expect(new URL(call.url).pathname).toBe("/v1/messages");
    // SDK 1.x sends the key as a bearer token (API version 2026-10-21).
    expect(call.headers.get("authorization")).toBe(
      "Bearer sk-ant-student-test",
    );
    expect(call.headers.get("anthropic-beta")).toContain(
      "server-side-fallback-2026-07-01",
    );
    expect(call.body).toMatchObject({
      model: "claude-opus-5-5",
      fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema" } },
    });
    expect(call.body).not.toHaveProperty("temperature");
  });

  it("sends no fallback for Claude Haiku, which has none", async () => {
    answers({ content: LETTER });
    await draftLetter(sampleProfile, undefined, [
      anthropicProvider("sk-ant-student-test", "claude-haiku-5-5"),
    ]);
    expect(sent[0].body).not.toHaveProperty("fallbacks");
    expect(sent[0].headers.get("anthropic-beta") ?? "").not.toContain(
      "server-side-fallback",
    );
    expect(sent[0].body).toMatchObject({ output_config: { effort: "medium" } });
  });

  it("says when the student's own key is refused, for Claude and OpenAI", async () => {
    answers({ status: 401 });
    expect(
      await draftLetter(sampleProfile, undefined, [
        anthropicProvider("sk-ant-wrong", "claude-opus-5-5"),
      ]),
    ).toMatchObject({ fellBack: true, keyRefused: true });

    answers({ status: 401 });
    expect(
      await draftLetter(sampleProfile, undefined, [
        openAiProvider("sk-wrong", "gpt-6.2-sol"),
      ]),
    ).toMatchObject({ fellBack: true, keyRefused: true });

    // Busy is not a key problem.
    answers({ status: 429 }, { status: 429 });
    expect(
      await draftLetter(sampleProfile, undefined, [
        openAiProvider("sk-right", "gpt-6.2-sol"),
      ]),
    ).toMatchObject({ fellBack: true, keyRefused: false });
  });

  it("uses the templates when Claude declines, without asking anyone else", async () => {
    answers({ content: "", stop: "refusal" });
    const result = await draftLetter(sampleProfile, undefined, [
      anthropicProvider("sk-ant-student-test", "claude-opus-5-5"),
    ]);
    expect(result.fellBack).toBe(true);
    expect(sent).toHaveLength(1);
  });
});

describe("reading a CV", () => {
  const CV = `Ada Lovelace
Backend Developer
ada.lovelace@example.com | +49 151 2345 6789

EXPERIENCE
Backend Intern, Northwind Logistics
Sep 2024 – Present
- Built a REST API in Go that serves 40k shipment lookups a day

SKILLS
Go, PostgreSQL, Docker`;

  beforeEach(() => {
    vi.stubEnv("GROQ_API_KEY", "gsk_test");
    vi.stubEnv("CLOUDFLARE_ACCOUNT_ID", "");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("sorts the CV with the AI and drops what it invented", async () => {
    answers({
      content: JSON.stringify({
        fullName: "Ada Lovelace",
        headline: "Backend Developer",
        email: null,
        phone: null,
        location: null,
        links: { linkedin: null, github: null, website: null },
        summary: null,
        experiences: [
          {
            title: "Backend Intern",
            company: "Northwind Logistics",
            location: null,
            start: "Sep 2024",
            end: "present",
            bullets: [
              "Built a REST API in Go that serves 40k shipment lookups a day",
            ],
          },
          {
            title: "Staff Engineer",
            company: "Stripe",
            location: null,
            start: "2020",
            end: "2022",
            bullets: [],
          },
        ],
        educations: [],
        projects: [],
        skills: ["Go", "PostgreSQL", "Kubernetes"],
        languages: [],
        certifications: [],
      }),
    });
    const result = await readCv(CV, launchpadProviders());
    expect(result.fellBack).toBe(false);
    expect(result.value.experiences).toEqual([
      {
        title: "Backend Intern",
        company: "Northwind Logistics",
        location: "",
        start: "2024-09",
        end: null,
        bullets: [
          "Built a REST API in Go that serves 40k shipment lookups a day",
        ],
      },
    ]);
    expect(result.value.skills).not.toContain("Kubernetes");
    expect(result.value.email).toBe("ada.lovelace@example.com");
    expect(sent[0].body).toMatchObject({
      model: "openai/gpt-oss-120b",
      response_format: { type: "json_object" },
    });
  });

  it("still reads contact details and skills when the AI fails", async () => {
    answers({ status: 500 });
    const result = await readCv(CV, launchpadProviders());
    expect(result.fellBack).toBe(true);
    expect(result.value.fullName).toBe("Ada Lovelace");
    expect(result.value.skills).toEqual(
      expect.arrayContaining(["Go", "PostgreSQL", "Docker"]),
    );
    expect(result.value.experiences).toEqual([]);
  });
});
