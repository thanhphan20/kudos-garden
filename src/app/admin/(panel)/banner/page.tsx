import { requireAdmin } from "@/features/admin/auth";

export default async function AdminBannerPage() {
  await requireAdmin();
  return (
    <>
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Banner</h1>
      <p className="mt-2 text-ink-2">Coming soon: the announcement shown in the garden.</p>
    </>
  );
}
