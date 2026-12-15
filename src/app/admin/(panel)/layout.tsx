import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Button } from "@/components/ui";
import { signOutAction } from "@/features/admin/actions";
import { AdminNav } from "@/features/admin/AdminNav";
import { getAdminContext } from "@/features/admin/auth";

export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex flex-col gap-4 border-b border-[var(--line)] p-4 md:w-56 md:flex-none md:border-r md:border-b-0">
        <p className="font-heading text-xl font-semibold tracking-tight">
          Kudos Garden
        </p>
        <Suspense fallback={<SidebarSkeleton />}>
          <AdminSidebar />
        </Suspense>
      </aside>
      <main className="min-w-0 flex-1 p-6">{children}</main>
    </div>
  );
}

function SidebarSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex gap-1 motion-safe:animate-pulse md:flex-col"
    >
      {["overview", "kudos", "members", "banner"].map((link) => (
        <span key={link} className="h-10 w-16 bg-[var(--wash)] md:w-full" />
      ))}
    </div>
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

async function AdminSidebar() {
  // Match requireAdmin()'s cache key so the sidebar and page share the request.
  const context = await getAdminContext(undefined);
  if (context.status === "signed-out") redirect("/admin/login");
  if (context.status === "forbidden") {
    return (
      <div className="space-y-3">
        <p className="font-semibold">Not an admin</p>
        <p className="text-sm text-ink-2">
          Sign out and sign in with an admin account.
        </p>
        <SignOut />
      </div>
    );
  }

  return (
    <>
      <p className="-mt-4 text-sm text-ink-2">{context.workspace.name} admin</p>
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
    </>
  );
}
