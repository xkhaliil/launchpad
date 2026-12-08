import type { ReactNode } from "react";
import { AppShell } from "@/components/app/app-shell";

/**
 * Every signed-in screen. proxy.ts sends signed-out visitors to log in; the
 * shell loads the student's data from the database (lib/state/store.ts).
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
