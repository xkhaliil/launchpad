"use client";

import { ExternalLink, KeyRound, Sparkles } from "lucide-react";
import { type FormEvent, useId, useState } from "react";
import {
  AI_VENDORS,
  type AiVendor,
  modelLabel,
  type VendorInfo,
} from "@/lib/core/ai-vendors";
import {
  chooseAi,
  chooseAiModel,
  removeAiKey,
  saveAiKey,
} from "@/lib/state/ai-keys";
import { ask } from "@/lib/state/questions";
import { notify } from "@/lib/state/notices";
import { useAppState } from "@/lib/state/store";
import { Badge, btn, inputClass, listClass } from "./ui";

/*
 * Which AI writes the student's drafts: Launchpad's free AI, or their own
 * Claude, OpenAI or Gemini key. A key is checked with its company, stored
 * encrypted, and never shown again (only its last four characters).
 */

const radioClass =
  "size-4 shrink-0 accent-[var(--color-accent)] disabled:opacity-40";

function KeyForm({
  vendor,
  onDone,
}: {
  vendor: VendorInfo;
  onDone: () => void;
}) {
  const id = useId();
  const [key, setKey] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!key.trim()) return;
    setSaving(true);
    const saved = await saveAiKey(vendor.id, key);
    setSaving(false);
    if (saved) {
      setKey("");
      notify(`Your ${vendor.name} key works. Drafts now use it.`, "success");
      onDone();
    }
  };

  return (
    <form onSubmit={submit} className="mt-3 space-y-2 pl-7">
      <label htmlFor={id} className="text-sm font-medium">
        {vendor.company} API key
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id={id}
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder={vendor.keyPlaceholder}
          value={key}
          onChange={(event) => setKey(event.target.value)}
          className={`${inputClass} min-w-0 flex-1 font-mono text-sm`}
        />
        <button
          type="submit"
          className={btn.primary}
          disabled={saving || !key.trim()}
        >
          {saving ? "Checking…" : "Save key"}
        </button>
        <button type="button" className={btn.ghost} onClick={onDone}>
          Cancel
        </button>
      </div>
      <p className="text-xs leading-5 text-ink-muted">
        <a
          href={vendor.keyUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 underline underline-offset-2"
        >
          Create a key with {vendor.company}
          <ExternalLink className="size-3" aria-hidden />
        </a>
        . It is checked with {vendor.company}, then stored encrypted.
        {vendor.note ? ` ${vendor.note}` : ""}
      </p>
    </form>
  );
}

export function AiSettingsSection() {
  const { ai } = useAppState();
  const [adding, setAdding] = useState<AiVendor | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const choose = async (choice: AiVendor | null) => {
    setBusy("choice");
    await chooseAi(choice);
    setBusy(null);
  };

  return (
    <>
      <ul className={listClass}>
        <li className="py-3.5">
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="radio"
              name="ai-choice"
              className={`${radioClass} mt-0.5`}
              checked={ai.choice === null}
              disabled={busy !== null}
              onChange={() => choose(null)}
            />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 font-medium">
                <Sparkles className="size-4 text-accent" aria-hidden />
                Launchpad AI
                <Badge>Free</Badge>
              </span>
              <span className="mt-0.5 block text-ink-muted">
                {ai.launchpad
                  ? `${ai.launchpad}. Neither trains on your data.`
                  : "Not set up on this server yet: drafts come from templates."}
              </span>
            </span>
            {ai.choice === null ? <Badge tone="success">In use</Badge> : null}
          </label>
        </li>

        {AI_VENDORS.map((vendor) => {
          const key = ai.keys.find((item) => item.vendor === vendor.id);
          const inUse = ai.choice === vendor.id;
          return (
            <li key={vendor.id} className="py-3.5">
              <div className="flex items-start gap-3 text-sm">
                <input
                  type="radio"
                  name="ai-choice"
                  aria-label={`Use ${vendor.name}`}
                  className={`${radioClass} mt-0.5`}
                  checked={inUse}
                  disabled={!key || busy !== null}
                  onChange={() => choose(vendor.id)}
                />
                <span className="min-w-0 flex-1">
                  <span className="font-medium">{vendor.name}</span>
                  <span className="text-ink-muted"> · {vendor.company}</span>
                  <span className="mt-0.5 block text-ink-muted">
                    {key ? (
                      <>
                        <KeyRound
                          className="mr-1 inline size-3.5"
                          aria-hidden
                        />
                        Your key ••••{key.hint}
                      </>
                    ) : (
                      "Use your own key; your usage is billed by " +
                      vendor.company +
                      "."
                    )}
                  </span>
                </span>
                {key ? (
                  <span className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                    {inUse ? <Badge tone="success">In use</Badge> : null}
                    <select
                      aria-label={`${vendor.name} model`}
                      value={key.model}
                      disabled={busy !== null}
                      onChange={async (event) => {
                        setBusy(vendor.id);
                        await chooseAiModel(vendor.id, event.target.value);
                        setBusy(null);
                      }}
                      className="h-8 rounded-full border border-ink/15 bg-surface px-3 text-[13px]"
                    >
                      {key.models.map((model) => (
                        <option key={model} value={model}>
                          {modelLabel(vendor.id, model)}
                          {" · "}
                          {vendor.models.find((item) => item.id === model)
                            ?.note ?? ""}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className={btn.small}
                      disabled={busy !== null}
                      aria-label={`Remove your ${vendor.name} key`}
                      onClick={async () => {
                        if (!(await ask.removeAiKey(vendor.name))) return;
                        setBusy(vendor.id);
                        if (await removeAiKey(vendor.id)) {
                          notify(
                            `Your ${vendor.name} key was deleted.`,
                            "success",
                          );
                        }
                        setBusy(null);
                      }}
                    >
                      Remove
                    </button>
                  </span>
                ) : adding === vendor.id ? null : (
                  <button
                    type="button"
                    className={btn.small}
                    onClick={() => setAdding(vendor.id)}
                  >
                    Add key
                  </button>
                )}
              </div>
              {adding === vendor.id && !key ? (
                <KeyForm vendor={vendor} onDone={() => setAdding(null)} />
              ) : null}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs leading-5 text-ink-muted">
        Whichever you choose writes from your profile facts only, and anything
        missing is left as [ADD: …] for you. With your own key, your drafts go
        only to that company. Switch any time from the top bar.
      </p>
    </>
  );
}
