import { requireAdmin } from "@/features/admin/auth";

export default async function OverviewPage() {
  await requireAdmin();
  return (
    <>
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Overview</h1>
      <p className="mt-2 text-ink-2">Coming soon.</p>
    </>
  );
}
