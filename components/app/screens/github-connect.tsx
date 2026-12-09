"use client";

import { ExternalLink, GitBranch, Lock } from "lucide-react";
import { useId, useState } from "react";
import { connectGithub } from "@/lib/state/github";
import { checkRepos } from "@/lib/state/github-run";
import { btn, inputClass } from "../ui";

/*
 * Connecting GitHub with a personal access token, as gitms does. The GitHub
 * App (plan.md, section 6.1) replaces this later with a one-click install.
 */

const NEW_TOKEN_URL =
  "https://github.com/settings/tokens/new?scopes=repo,user&description=Launchpad";

/** Classic tokens start ghp_, fine-grained ones github_pat_. */
const TOKEN_SHAPE = /^(ghp_|github_pat_)[A-Za-z0-9_]{20,}$/;

/**
 * `embedded`: only the steps and the token field, inside another screen's
 * own heading (onboarding).
 */
export function ConnectGithub({ embedded = false }: { embedded?: boolean }) {
  const id = useId();
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const clean = token.trim();
  const odd = clean.length > 0 && !TOKEN_SHAPE.test(clean);

  const steps = [
    <>
      <a
        href={NEW_TOKEN_URL}
        target="_blank"
        rel="noreferrer noopener"
        className="inline-flex items-center gap-1 font-medium text-accent-strong underline underline-offset-2"
      >
        Open GitHub’s token page
        <ExternalLink className="size-3.5" aria-hidden />
      </a>{" "}
      (it opens in a new tab, with the right boxes ticked).
    </>,
    <>
      Scroll down and press{" "}
      <strong className="font-medium">Generate token</strong>.
    </>,
    <>
      Copy the token (it starts with <code>ghp_</code>) and paste it here.
    </>,
  ];

  const body = (
    <>
      <ol className="mt-6 max-w-xl space-y-3 text-sm">
        {steps.map((step, index) => (
          <li key={index} className="flex gap-3">
            <span
              aria-hidden
              className="grid size-6 shrink-0 place-items-center rounded-full bg-ink/6 text-xs font-medium tabular-nums"
            >
              {index + 1}
            </span>
            <span className="pt-0.5">{step}</span>
          </li>
        ))}
      </ol>

      <form
        className="mt-6 max-w-xl"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!clean) return;
          setBusy(true);
          const ok = await connectGithub(clean);
          setBusy(false);
          if (ok) {
            setToken("");
            // Connected: the first check starts at once (read-only).
            void checkRepos();
          }
        }}
      >
        <label htmlFor={`${id}-token`} className="block text-sm font-medium">
          Your GitHub token
        </label>
        <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
          <input
            id={`${id}-token`}
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder="ghp_…"
            value={token}
            aria-describedby={odd ? `${id}-odd` : undefined}
            onChange={(event) => setToken(event.target.value)}
            className={`${inputClass} h-11 font-mono text-sm`}
          />
          <button
            type="submit"
            className={`${btn.accent} h-11 px-5`}
            disabled={busy || !clean}
          >
            {busy ? "Checking the token…" : "Connect"}
          </button>
        </div>
        {odd ? (
          <p id={`${id}-odd`} className="mt-2 text-sm text-accent-strong">
            This does not look like a GitHub token. It should start with{" "}
            <code>ghp_</code> or <code>github_pat_</code>.
          </p>
        ) : null}
      </form>

      <p className="mt-5 flex max-w-xl gap-2 text-sm text-ink-muted">
        <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
        The token is encrypted before it is stored, never shown again, and
        deleted when you disconnect. A fine-grained token works too (Metadata
        read, Contents and Administration write), but cannot change your bio.
      </p>
    </>
  );

  if (embedded) return <div>{body}</div>;

  return (
    <section
      aria-labelledby={`${id}-title`}
      data-motion="tile"
      data-motion-hide
      className="rounded-3xl border border-dashed border-ink/20 px-6 py-10 sm:px-10"
    >
      <span className="grid size-12 place-items-center rounded-full bg-ink text-paper">
        <GitBranch className="size-5" aria-hidden />
      </span>
      <h2
        id={`${id}-title`}
        className="mt-5 text-xl font-medium tracking-tight"
      >
        Connect your GitHub account
      </h2>
      <p className="mt-1.5 max-w-xl text-ink-muted">
        Takes about a minute. Launchpad uses a token GitHub gives you to read
        your repositories and, only after you approve a change, to write it.
      </p>

      {body}
    </section>
  );
}
