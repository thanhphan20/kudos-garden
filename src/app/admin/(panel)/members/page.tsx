import { requireAdmin } from "@/features/admin/auth";

export default async function AdminMembersPage() {
  await requireAdmin();
  return (
    <>
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Members</h1>
      <p className="mt-2 text-ink-2">Coming soon: rename, hide, change roles, ban and merge members.</p>
    </>
  );
}
