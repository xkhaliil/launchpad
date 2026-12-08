/*
 * The AI companies a student can bring their own key for, and the models
 * Launchpad offers for each (first = default). Shared by the screens and
 * the server; no secrets here.
 *
 * Model IDs checked against each vendor's model list on 2026-11-20. When a
 * student saves a key, only the models that key can use are offered.
 */

export type AiVendor = "anthropic" | "openai" | "gemini";

export type VendorModel = { id: string; label: string; note: string };

export type VendorInfo = {
  id: AiVendor;
  /** What the student sees: "Claude", "OpenAI", "Gemini". */
  name: string;
  company: string;
  /** Where to create a key. */
  keyUrl: string;
  keyPlaceholder: string;
  models: VendorModel[];
  /** Something to know before pasting a key. */
  note?: string;
};

export const AI_VENDORS: VendorInfo[] = [
  {
    id: "anthropic",
    name: "Claude",
    company: "Anthropic",
    keyUrl: "https://platform.claude.com/settings/keys",
    keyPlaceholder: "sk-ant-…",
    models: [
      { id: "claude-opus-5-5", label: "Claude Opus 5.5", note: "Best writing" },
      { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5", note: "Balanced" },
      { id: "claude-haiku-5-5", label: "Claude Haiku 5.5", note: "Cheapest" },
    ],
  },
  {
    id: "openai",
    name: "OpenAI",
    company: "OpenAI",
    keyUrl: "https://platform.openai.com/api-keys",
    keyPlaceholder: "sk-…",
    models: [
      { id: "gpt-6.2-sol", label: "GPT-6.2 Sol", note: "Balanced" },
      { id: "gpt-6.2-astra", label: "GPT-6.2 Astra", note: "Most capable" },
      { id: "gpt-6-luna", label: "GPT-6 Luna", note: "Cheapest" },
    ],
  },
  {
    id: "gemini",
    name: "Gemini",
    company: "Google",
    keyUrl: "https://aistudio.google.com/apikey",
    keyPlaceholder: "AIza…",
    models: [
      { id: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen", note: "Balanced" },
      { id: "gemini-4-carbon", label: "Gemini 4 Carbon", note: "Most capable" },
      {
        id: "gemini-3.5-flash-lite",
        label: "Gemini 3.5 Flash-Lite",
        note: "Cheapest",
      },
    ],
    note: "Use a key from a Google Cloud project with billing turned on: on Google's free tier, Google may use what you send to improve its products.",
  },
];

export const AI_VENDOR_IDS = AI_VENDORS.map((vendor) => vendor.id) as [
  AiVendor,
  ...AiVendor[],
];

export function vendorInfo(id: AiVendor): VendorInfo {
  return AI_VENDORS.find((vendor) => vendor.id === id) ?? AI_VENDORS[0];
}

export function modelLabel(vendor: AiVendor, model: string): string {
  return (
    vendorInfo(vendor).models.find((item) => item.id === model)?.label ?? model
  );
}

/** The student's AI settings, as the browser sees them (no keys). */
export type AiSettings = {
  /** A vendor whose key the student saved, or null for Launchpad's AI. */
  choice: AiVendor | null;
  /** Launchpad's free providers on this server; null: none (templates). */
  launchpad: string | null;
  keys: {
    vendor: AiVendor;
    /** The key's last four characters. */
    hint: string;
    model: string;
    /** The models this key can use, from the vendor's list above. */
    models: string[];
  }[];
};

/** What writes the next draft, in a few words. */
export function activeAiLabel(ai: AiSettings): string {
  const key = ai.keys.find((item) => item.vendor === ai.choice);
  if (key) return modelLabel(key.vendor, key.model);
  return ai.launchpad ? "Launchpad AI" : "Templates";
}

/** Whether an AI (not the templates) writes the next draft. */
export function aiReady(ai: AiSettings): boolean {
  return ai.keys.some((item) => item.vendor === ai.choice) || !!ai.launchpad;
}
