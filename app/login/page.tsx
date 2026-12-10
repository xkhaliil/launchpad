import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { adminConfig } from "@/lib/server/admin/session";

export const metadata: Metadata = {
  title: "Log in",
};

export default function LogInPage() {
  // An email at this domain asks for the admin password (only the domain
  // reaches the browser, and only when the admin panel is set up).
  const adminDomain = adminConfig()?.email.split("@")[1] ?? null;
  return (
    <AuthShell
      title="Welcome back"
      lead="Log in to pick up where you left off."
    >
      <Suspense>
        <AuthForm mode="login" adminDomain={adminDomain} />
      </Suspense>
    </AuthShell>
  );
}
