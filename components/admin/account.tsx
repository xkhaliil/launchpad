import { LogOut } from "lucide-react";
import { adminLogout } from "@/app/actions/admin";
import { requireAdmin } from "@/lib/server/admin/auth";

/**
 * The signed-in admin and the way out. In the dark sidebar on wide
 * screens, in the top bar on phones.
 */
export async function AdminAccount() {
  const session = await requireAdmin();
  const until = new Date(session.expiresAt).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return (
    <div className="flex items-center gap-3">
      <div className="hidden min-w-0 flex-1 lg:block">
        <p className="truncate text-sm font-medium">{session.email}</p>
        <p className="truncate text-xs text-paper/55">
          Signed in until {until}
        </p>
      </div>
      <form action={adminLogout}>
        <button
          type="submit"
          className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:text-paper/70 lg:hover:bg-paper/8 lg:hover:text-paper"
        >
          <LogOut aria-hidden className="size-4" strokeWidth={1.75} />
          Log out
        </button>
      </form>
    </div>
  );
}
