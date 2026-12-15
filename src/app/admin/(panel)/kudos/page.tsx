import { requireAdmin } from "@/features/admin/auth";

export default async function AdminKudosPage() {
  await requireAdmin();
  return (
    <>
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Kudos</h1>
      <p className="mt-2 text-ink-2">Coming soon: create, edit, delete and restore kudos.</p>
    </>
  );
}
