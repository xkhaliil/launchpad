"use client";

import { Eye, EyeOff, LoaderCircle, Lock } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useActionState, useId, useState } from "react";
import { adminLogin, type LoginState } from "@/app/actions/admin";
import { btn, inputClass } from "@/components/app/ui";

export function AdminLoginForm() {
  const id = useId();
  const next = useSearchParams().get("next") ?? "/admin";
  const [state, action, pending] = useActionState<LoginState, FormData>(
    adminLogin,
    { error: null, email: "" },
  );
  const [visible, setVisible] = useState(false);

  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <span className="text-sm font-medium">Email</span>
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          autoFocus
          defaultValue={state.email}
          className={`${inputClass} mt-1.5 h-11`}
        />
      </label>
      <div>
        <label htmlFor={`${id}-password`} className="text-sm font-medium">
          Password
        </label>
        <div className="relative mt-1.5">
          <input
            id={`${id}-password`}
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            required
            className={`${inputClass} h-11 pr-12`}
          />
          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            aria-label={visible ? "Hide the password" : "Show the password"}
            aria-pressed={visible}
            className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
          >
            {visible ? (
              <EyeOff aria-hidden className="size-4" />
            ) : (
              <Eye aria-hidden className="size-4" />
            )}
          </button>
        </div>
      </div>
      {state.error ? (
        <p
          role="alert"
          className="rounded-xl bg-danger/8 px-3.5 py-2.5 text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className={`${btn.primary} h-11 w-full`}
      >
        {pending ? (
          <>
            <LoaderCircle aria-hidden className="size-4 animate-spin" />
            Checking…
          </>
        ) : (
          <>
            <Lock aria-hidden className="size-4" />
            Sign in
          </>
        )}
      </button>
    </form>
  );
}
