import Link from "next/link";
import { redirect } from "next/navigation";
import { Button, Panel } from "@/components/ui";
import { requireAdmin } from "@/features/admin/auth";
import {
  AddWordsForm,
  RemoveWordButton,
} from "@/features/admin/moderation/BlockedWordControls";
import {
  pageHref,
  pageNumber,
  Pagination,
  queryValue,
  RecordDate,
  type SearchParams,
} from "@/features/admin/RecordPage";
import { listBlockedWords } from "@/features/admin/server";

const path = "/admin/moderation";
const pageSize = 50;

export default async function AdminModerationPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { supabase, workspace } = await requireAdmin();
  const params = await searchParams;
  const q = queryValue(params, "q").trim().slice(0, 40);
  const filters = { q };
  const page = pageNumber(queryValue(params, "page"));
  const words = await listBlockedWords(supabase, workspace.id, {
    search: q,
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
  const pages = words.ok ? Math.max(1, Math.ceil(words.total / pageSize)) : 1;
  if (words.ok && page > pages) redirect(pageHref(path, filters, pages));

  return (
    <div className="mx-auto grid max-w-4xl gap-5">
      <header>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Blocked words
        </h1>
        <p className="mt-2 max-w-xl text-ink-2">
          Kudos notes and display names that contain one of these are refused.
          Admins are never filtered.
        </p>
      </header>
      <Panel className="p-4 sm:p-5">
        <AddWordsForm />
      </Panel>
      <form
        key={pageHref(path, filters, page)}
        action={path}
        className="flex flex-wrap items-end gap-3"
        aria-label="Search blocked words"
      >
        <label className="grid flex-1 gap-1 text-sm font-semibold sm:max-w-xs">
          Search the list
          <input
            className="field"
            type="search"
            name="q"
            defaultValue={q}
            maxLength={40}
          />
        </label>
        <Button type="submit" variant="secondary">
          Search
        </Button>
        <Link href={path} className="py-3 text-sm underline">
          Clear search
        </Link>
      </form>
      {!words.ok ? (
        <p role="alert" className="err">
          Couldn&apos;t load the list. {words.error}
        </p>
      ) : (
        <>
          <Panel aria-label="Blocked words" className="min-w-0 p-3 sm:p-4">
            {words.data.length === 0 ? (
              <p className="text-ink-2">
                {q ? "No words match this search." : "The list is empty."}
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <caption className="sr-only">
                  {words.total} blocked {words.total === 1 ? "word" : "words"}
                </caption>
                <thead className="border-b border-[var(--line)] text-ink-2">
                  <tr>
                    <th scope="col" className="p-2">
                      Word
                    </th>
                    <th scope="col" className="p-2">
                      Added
                    </th>
                    <th scope="col" className="p-2">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {words.data.map(({ word, created_at }) => (
                    <tr key={word}>
                      <th scope="row" className="p-2 font-semibold wrap-anywhere">
                        {word}
                      </th>
                      <td className="p-2">
                        <RecordDate value={created_at} />
                      </td>
                      <td className="p-2">
                        <RemoveWordButton word={word} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
          <Pagination path={path} filters={filters} page={page} pages={pages} />
        </>
      )}
    </div>
  );
}
