import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Button } from "@/components/ui";
import { signOutAction } from "@/features/admin/actions";
import { AdminNav } from "@/features/admin/AdminNav";
import { getAdminContext } from "@/features/admin/auth";

export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p role="status" className="p-6 text-ink-2">Loading…</p>}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}

function SignOut() {
  return (
    <form action={signOutAction}>
      <Button type="submit" variant="secondary" size="sm">
        Sign out
      </Button>
    </form>
  );
}

async function AdminGate({ children }: { children: ReactNode }) {
  const context = await getAdminContext();
  if (context.status === "signed-out") redirect("/admin/login");
  if (context.status === "forbidden") {
    return (
      <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 px-6">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Not an admin</h1>
        <p className="text-ink-2">
          {context.email ?? "This account"} isn&apos;t an admin of this garden. Sign in with an admin account.
        </p>
        <div>
          <SignOut />
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex flex-col gap-4 border-b border-[var(--line)] p-4 md:w-56 md:flex-none md:border-r md:border-b-0">
        <p className="font-heading text-xl font-semibold tracking-tight">
          Kudos Garden
          <span className="block text-sm font-normal text-ink-2">{context.workspace.name} admin</span>
        </p>
        <AdminNav />
        <div className="flex flex-col gap-2 md:mt-auto">
          <p className="truncate text-xs text-ink-2">
            {context.email} · {context.isOwner ? "owner" : "admin"}
          </p>
          <Link href="/" className="text-sm underline">
            View the garden
          </Link>
          <SignOut />
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-6">{children}</main>
    </div>
  );
}
