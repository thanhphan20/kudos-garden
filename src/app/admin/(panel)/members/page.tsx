import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Button, Panel } from "@/components/ui";
import { requireAdmin } from "@/features/admin/auth";
import { DeleteMemberDialog } from "@/features/admin/members/DeleteMemberDialog";
import { MemberDialog } from "@/features/admin/members/MemberDialog";
import {
  MergeDialog,
  type MemberKudosCounts,
} from "@/features/admin/members/MergeDialog";
import { MemberIslandSelect } from "../islands/IslandControls";
import { loadAdminMembers } from "@/features/admin/records";
import {
  pageHref,
  pageNumber,
  Pagination,
  queryValue,
  RecordDate,
  RecordSelect,
  type SearchParams,
} from "@/features/admin/RecordPage";

const path = "/admin/members";
const pageSize = 25;
const statuses = z.enum(["active", "banned", "deleted", "all"]);
const columns = [
  "Name",
  "Role",
  "Island",
  "Hidden",
  "Banned",
  "Deleted",
  "Account",
  "Joined",
  "Given",
  "Received",
  "Actions",
];

export default async function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { supabase, workspace, isOwner } = await requireAdmin();
  const params = await searchParams;
  const q = queryValue(params, "q").trim().slice(0, 40);
  const status =
    statuses.safeParse(queryValue(params, "status")).data ?? "active";
  const filters = { q, status };
  const page = pageNumber(queryValue(params, "page"));
  const [members, counts, islandRows, memberIslands] = await Promise.all([
    loadAdminMembers(supabase, workspace.id),
    supabase.rpc("admin_member_kudos_counts", { p_workspace: workspace.id }),
    supabase
      .from("islands")
      .select("id, name")
      .eq("workspace_id", workspace.id)
      .is("deleted_at", null)
      .order("created_at")
      .order("id"),
    supabase.from("members").select("id, island_id").eq("workspace_id", workspace.id),
  ]);
  const islands = islandRows.data ?? [];
  const islandOf = new Map((memberIslands.data ?? []).map((row) => [row.id, row.island_id as string]));
  const totals = counts.error ? null : (counts.data as MemberKudosCounts);
  const matches = members.ok
    ? members.data.filter((member) => {
        if (!member.display_name.toLowerCase().includes(q.toLowerCase()))
          return false;
        if (status === "deleted") return Boolean(member.deleted_at);
        if (status === "banned")
          return Boolean(member.banned_at) && !member.deleted_at;
        if (status === "active") return !member.deleted_at && !member.banned_at;
        return true;
      })
    : [];
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  if (members.ok && page > pages) redirect(pageHref(path, filters, pages));
  const rows = matches.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="mx-auto grid max-w-7xl gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Members
        </h1>
        {members.ok && totals && (
          <MergeDialog members={members.data} counts={totals} />
        )}
      </div>
      <form
        key={pageHref(path, filters, page)}
        action={path}
        className="flex flex-wrap items-end gap-3"
        aria-label="Filter members"
      >
        <label className="grid flex-1 gap-1 text-sm font-semibold sm:max-w-xs">
          Search by name
          <input
            className="field"
            type="search"
            name="q"
            defaultValue={q}
            maxLength={40}
          />
        </label>
        <label className="grid min-w-28 gap-1 text-sm font-semibold">
          Status
          <RecordSelect
            className="capitalize"
            name="status"
            defaultValue={status}
          >
            {statuses.options.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </RecordSelect>
        </label>
        <Button type="submit" variant="secondary">
          Apply filters
        </Button>
        <Link href={path} className="py-3 text-sm underline">
          Clear filters
        </Link>
      </form>
      {counts.error && (
        <p role="alert" className="err">
          Couldn&apos;t load kudos totals.
        </p>
      )}
      {!members.ok ? (
        <p role="alert" className="err">
          Couldn&apos;t load members. {members.error}
        </p>
      ) : (
        <>
          <Panel aria-label="Member results" className="min-w-0 p-3 sm:p-4">
            {rows.length === 0 ? (
              <p className="text-ink-2">No members match these filters.</p>
            ) : (
              <div
                className="overflow-x-auto"
                tabIndex={0}
                role="region"
                aria-label="Members table"
              >
                <table className="w-full min-w-[50rem] text-left text-sm">
                  <thead className="border-b border-[var(--line)] text-ink-2">
                    <tr>
                      {columns.map((column) => (
                        <th key={column} scope="col" className="p-2">
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)]">
                    {rows.map((member) => (
                      <tr key={member.id}>
                        <th
                          scope="row"
                          className="p-2 font-semibold wrap-anywhere"
                        >
                          {member.display_name}
                        </th>
                        <td className="p-2 capitalize">{member.role}</td>
                        <td className="p-2">
                          {islandOf.has(member.id) && (
                            <MemberIslandSelect
                              memberId={member.id}
                              memberName={member.display_name}
                              islandId={islandOf.get(member.id)!}
                              islands={islands}
                            />
                          )}
                        </td>
                        <td className="p-2">{member.hidden ? "Yes" : "No"}</td>
                        <td className="p-2">
                          {member.banned_at ? "Yes" : "No"}
                        </td>
                        <td className="p-2">
                          {member.deleted_at ? "Yes" : "No"}
                        </td>
                        <td className="p-2">
                          {member.has_account ? "Yes" : "No"}
                        </td>
                        <td className="p-2">
                          <RecordDate value={member.created_at} />
                        </td>
                        <td className="p-2">
                          <Link
                            className="underline"
                            href={`/admin/kudos?giver=${member.id}`}
                            aria-label={`Kudos given by ${member.display_name}`}
                          >
                            {totals ? (totals[member.id]?.given ?? 0) : "View"}
                          </Link>
                        </td>
                        <td className="p-2">
                          <Link
                            className="underline"
                            href={`/admin/kudos?receiver=${member.id}`}
                            aria-label={`Kudos received by ${member.display_name}`}
                          >
                            {totals
                              ? (totals[member.id]?.received ?? 0)
                              : "View"}
                          </Link>
                        </td>
                        <td className="p-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              className="underline"
                              href={`/admin/kudos?member=${member.id}`}
                              aria-label={`All kudos for ${member.display_name}`}
                            >
                              View kudos
                            </Link>
                            <MemberDialog member={member} isOwner={isOwner} />
                            {/* Only an owner removes an admin or owner; the database checks it too. */}
                            {(isOwner || member.role === "member") &&
                              (member.deleted_at ? (
                                <>
                                  <DeleteMemberDialog member={member} mode="restore" />
                                  {member.role !== "owner" &&
                                    totals &&
                                    (totals[member.id]?.total ?? 0) === 0 && (
                                      <DeleteMemberDialog member={member} mode="purge" />
                                    )}
                                </>
                              ) : (
                                <DeleteMemberDialog member={member} mode="delete" />
                              ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
          <Pagination path={path} filters={filters} page={page} pages={pages} />
        </>
      )}
    </div>
  );
}
