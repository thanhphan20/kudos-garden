import Link from "next/link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Button, Panel } from "@/components/ui";
import { requireAdmin } from "@/features/admin/auth";
import { kudosKinds, listKudosPeople } from "@/features/admin/kudos/data";
import { KudosTable } from "@/features/admin/kudos/KudosTable";
import { KudosDialog } from "@/features/admin/kudos/KudosDialog";
import {
  pageHref,
  pageNumber,
  Pagination,
  queryValue,
  RecordSelect,
  type SearchParams,
} from "@/features/admin/RecordPage";
import { listAdminKudos } from "@/features/admin/server";

const path = "/admin/kudos";
const limit = 25;
const statusSchema = z.enum(["all", "active", "deleted"]);
const kindSchema = z.enum(kudosKinds);
const uuid = z.uuid();
const date = z.iso.date().refine((value) => !value.startsWith("0000"));

export default async function AdminKudosPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { supabase, workspace } = await requireAdmin();
  const params = await searchParams;
  const page = pageNumber(queryValue(params, "page"));
  const search = queryValue(params, "q").trim().slice(0, 120);
  const giver = uuid.safeParse(queryValue(params, "giver")).data;
  const receiver = uuid.safeParse(queryValue(params, "receiver")).data;
  const memberId = uuid.safeParse(queryValue(params, "member")).data;
  const kind = kindSchema.safeParse(queryValue(params, "kind")).data;
  const status =
    statusSchema.safeParse(queryValue(params, "status")).data ?? "all";
  const from = date.safeParse(queryValue(params, "from")).data;
  const through = date.safeParse(queryValue(params, "through")).data;
  const reversedDates = from && through && from > through;
  const filters = {
    q: search,
    giver: giver ?? "",
    receiver: receiver ?? "",
    member: memberId ?? "",
    kind: kind ?? "",
    status,
    from: from ?? "",
    through: through ?? "",
  };

  const [people, kudos] = await Promise.all([
    listKudosPeople(supabase, workspace.id),
    listAdminKudos(supabase, {
      workspaceId: workspace.id,
      status,
      search,
      giver,
      receiver,
      memberId,
      kind,
      since: from && `${from}T00:00:00Z`,
      through: through && `${through}T23:59:59.999999Z`,
      limit,
      offset: (page - 1) * limit,
    }),
  ]);
  const pages = kudos.ok ? Math.max(1, Math.ceil(kudos.total / limit)) : 1;
  if (kudos.ok && page > pages) redirect(pageHref(path, filters, pages));
  const resultsKey = pageHref(path, filters, page);
  const member = people.ok
    ? people.data.find((person) => person.id === memberId)
    : undefined;

  return (
    <div className="mx-auto grid max-w-7xl gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Kudos
        </h1>
        {people.ok && <KudosDialog people={people.data} />}
      </div>
      <form
        key={resultsKey}
        action={path}
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Filter kudos"
      >
        {memberId && <input type="hidden" name="member" value={memberId} />}
        <label className="grid gap-1 text-sm font-semibold">
          Search
          <input
            className="field"
            type="search"
            name="q"
            defaultValue={search}
            maxLength={120}
            placeholder="Note, person or kind"
          />
        </label>
        {people.ok &&
          (["giver", "receiver"] as const).map((direction) => (
            <label
              key={direction}
              className="grid gap-1 text-sm font-semibold capitalize"
            >
              {direction}
              <RecordSelect name={direction} defaultValue={filters[direction]}>
                <option value="">Anyone</option>
                {people.data.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.label}
                  </option>
                ))}
              </RecordSelect>
            </label>
          ))}
        <label className="grid gap-1 text-sm font-semibold">
          Kind
          <RecordSelect
            className="capitalize"
            name="kind"
            defaultValue={kind ?? ""}
          >
            <option value="">All kinds</option>
            {kudosKinds.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </RecordSelect>
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          From (UTC)
          <input
            className="field min-w-0"
            type="date"
            name="from"
            defaultValue={from}
          />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Through (UTC)
          <input
            className="field min-w-0"
            type="date"
            name="through"
            defaultValue={through}
          />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Status
          <RecordSelect name="status" defaultValue={status}>
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="deleted">Deleted</option>
          </RecordSelect>
        </label>
        <div className="flex flex-wrap items-end gap-3">
          <Button type="submit" variant="secondary">
            Apply filters
          </Button>
          <Link href={path} className="py-3 text-sm underline">
            Clear filters
          </Link>
        </div>
      </form>
      {memberId && (
        <p className="text-sm">
          Given or received by {member?.display_name ?? "the selected member"}.{" "}
          <Link
            className="underline"
            href={pageHref(path, { ...filters, member: "" }, 1)}
          >
            Remove member filter
          </Link>
        </p>
      )}
      {reversedDates && (
        <p role="alert" className="err">
          Choose an end date on or after the start date.
        </p>
      )}
      {!people.ok && (
        <p role="alert" className="err">
          {people.error}
        </p>
      )}
      {!kudos.ok ? (
        <p role="alert" className="err">
          Couldn&apos;t load kudos. {kudos.error}
        </p>
      ) : (
        <>
          <Panel aria-label="Kudos results" className="min-w-0 p-3 sm:p-4">
            <KudosTable
              key={resultsKey}
              rows={kudos.data}
              people={people.ok ? people.data : null}
            />
          </Panel>
          <Pagination path={path} filters={filters} page={page} pages={pages} />
        </>
      )}
    </div>
  );
}
