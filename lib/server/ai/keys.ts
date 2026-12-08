import type { AiKey } from "@/generated/prisma/client";
import {
  type AiSettings,
  type AiVendor,
  vendorInfo,
} from "@/lib/core/ai-vendors";
import type { SessionUser } from "../auth";
import { db } from "../db";
import { decryptToken, encryptToken } from "../github/token";
import { anthropicModels, anthropicProvider } from "./anthropic";
import {
  type ChatProvider,
  geminiProvider,
  KeyRefused,
  launchpadDescription,
  launchpadProviders,
  openAiProvider,
} from "./chat";

/*
 * A student's own AI keys. A pasted key is checked with the vendor first
 * (a free model-list call), then encrypted (AES-256-GCM, the same as GitHub
 * tokens) before it is stored. It is decrypted only here, for one request,
 * and never sent back to the browser.
 */

/** A problem the student can act on. */
export class KeyProblem extends Error {}

const MODEL_LISTS: Record<Exclude<AiVendor, "anthropic">, string> = {
  openai: "https://api.openai.com/v1/models",
  gemini: "https://generativelanguage.googleapis.com/v1beta/openai/models",
};

/** The model IDs a key can use, from the vendor's own list. */
async function listModels(vendor: AiVendor, key: string): Promise<string[]> {
  if (vendor === "anthropic") return anthropicModels(key);
  const response = await fetch(MODEL_LISTS[vendor], {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  // Google answers a bad key with 400, the others with 401/403.
  if ([400, 401, 403].includes(response.status)) throw new KeyRefused();
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = (await response.json()) as { data?: { id?: unknown }[] };
  return (body.data ?? []).map((model) =>
    String(model.id ?? "").replace(/^models\//, ""),
  );
}

/** Checks, encrypts and stores a key; the student uses it from now on. */
export async function saveKey(
  user: SessionUser,
  vendor: AiVendor,
  pasted: string,
) {
  const key = pasted.trim();
  const info = vendorInfo(vendor);
  if (key.length < 20 || key.length > 400 || /\s/.test(key)) {
    throw new KeyProblem(
      "That does not look like an API key. Copy the whole key and paste it again.",
    );
  }

  let available: string[];
  try {
    available = await listModels(vendor, key);
  } catch (error) {
    throw new KeyProblem(
      error instanceof KeyRefused
        ? `${info.company} refused this key. Check that you copied all of it.`
        : `${info.company} could not be reached to check the key. Try again in a minute.`,
    );
  }
  const models = info.models
    .map((model) => model.id)
    .filter((id) => available.includes(id));
  if (models.length === 0) {
    throw new KeyProblem(
      `This key works, but it cannot use the ${info.name} models Launchpad offers (${info.models.map((model) => model.label).join(", ")}).`,
    );
  }

  const where = { userId_vendor: { userId: user.id, vendor } };
  const existing = await db().aiKey.findUnique({
    where,
    select: { model: true },
  });
  const data = {
    encryptedKey: encryptToken(key),
    keyHint: key.slice(-4),
    model:
      existing && models.includes(existing.model) ? existing.model : models[0],
    models,
  };
  await db().$transaction([
    db().aiKey.upsert({
      where,
      create: { userId: user.id, vendor, ...data },
      update: data,
    }),
    db().user.update({ where: { id: user.id }, data: { aiChoice: vendor } }),
  ]);
}

export async function removeKey(user: SessionUser, vendor: AiVendor) {
  await db().$transaction([
    db().aiKey.deleteMany({ where: { userId: user.id, vendor } }),
    // Using it? Back to Launchpad's AI.
    db().user.updateMany({
      where: { id: user.id, aiChoice: vendor },
      data: { aiChoice: null },
    }),
  ]);
}

/** Launchpad's AI (null) or a vendor whose key is saved. */
export async function setChoice(user: SessionUser, choice: AiVendor | null) {
  if (choice) {
    const key = await db().aiKey.findUnique({
      where: { userId_vendor: { userId: user.id, vendor: choice } },
      select: { id: true },
    });
    if (!key) {
      throw new KeyProblem(
        `Add your ${vendorInfo(choice).name} key in Settings first.`,
      );
    }
  }
  await db().user.update({
    where: { id: user.id },
    data: { aiChoice: choice },
  });
}

export async function setModel(
  user: SessionUser,
  vendor: AiVendor,
  model: string,
) {
  const key = await db().aiKey.findUnique({
    where: { userId_vendor: { userId: user.id, vendor } },
    select: { models: true },
  });
  if (!key?.models.includes(model)) {
    throw new KeyProblem("That model is not available with this key.");
  }
  await db().aiKey.update({
    where: { userId_vendor: { userId: user.id, vendor } },
    data: { model },
  });
}

/** The browser's view: which AI is chosen and which keys exist (no keys). */
export function toAiSettings(
  choice: AiVendor | null,
  keys: Pick<AiKey, "vendor" | "keyHint" | "model" | "models">[],
): AiSettings {
  return {
    choice: keys.some((key) => key.vendor === choice) ? choice : null,
    launchpad: launchpadDescription(),
    keys: keys.map((key) => ({
      vendor: key.vendor,
      hint: key.keyHint,
      model: key.model,
      models: key.models,
    })),
  };
}

export async function aiSettings(userId: string): Promise<AiSettings> {
  const row = await db().user.findUnique({
    where: { id: userId },
    select: { aiChoice: true, aiKeys: { orderBy: { createdAt: "asc" } } },
  });
  return toAiSettings(row?.aiChoice ?? null, row?.aiKeys ?? []);
}

/**
 * Who writes this student's drafts. With their own key: only that vendor,
 * never handed over to another company. Otherwise Launchpad's free AI.
 * An empty list means the templates write.
 */
export async function providersFor(userId: string): Promise<ChatProvider[]> {
  const row = await db().user.findUnique({
    where: { id: userId },
    select: { aiChoice: true, aiKeys: true },
  });
  const key = row?.aiKeys.find((item) => item.vendor === row.aiChoice);
  if (!key) return launchpadProviders();
  const secret = decryptToken(key.encryptedKey);
  switch (key.vendor) {
    case "anthropic":
      return [anthropicProvider(secret, key.model)];
    case "openai":
      return [openAiProvider(secret, key.model)];
    case "gemini":
      return [geminiProvider(secret, key.model)];
  }
}
