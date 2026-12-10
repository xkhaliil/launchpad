import type { Metadata } from "next";
import { type ReactNode, Suspense } from "react";
import { AdminAccount } from "@/components/admin/account";
import { AdminFrame } from "@/components/admin/nav";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false },
};

/**
 * The admin panel. proxy.ts lets only a signed-in admin through, and every
 * page checks again (lib/server/admin/auth.ts) before reading anything.
 */
export default function AdminPanelLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <AdminFrame
      account={
        <Suspense fallback={<div className="h-9" />}>
          <AdminAccount />
        </Suspense>
      }
    >
      {children}
    </AdminFrame>
  );
}
