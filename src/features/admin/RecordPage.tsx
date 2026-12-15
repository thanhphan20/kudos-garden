import Link from "next/link";
import type { ComponentProps } from "react";

export type SearchParams = Record<string, string | string[] | undefined>;

export function RecordSelect({
  className = "",
  ...props
}: ComponentProps<"select">) {
  return (
    <select
      className={`field ${className}`}
      style={{ appearance: "auto" }}
      {...props}
    />
  );
}

export function queryValue(params: SearchParams, key: string) {
  const value = params[key];
  return typeof value === "string" ? value : "";
}

export function pageNumber(value: string) {
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 && page <= 10_000_000
    ? page
    : 1;
}

export function pageHref(
  path: string,
  filters: Record<string, string>,
  page: number,
) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  return params.size ? `${path}?${params}` : path;
}

export function Pagination({
  path,
  filters,
  page,
  pages,
}: {
  path: string;
  filters: Record<string, string>;
  page: number;
  pages: number;
}) {
  if (pages <= 1) return null;
  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center gap-4 text-sm"
    >
      <span>
        Page {page} of {pages}
      </span>
      {page > 1 && (
        <Link className="underline" href={pageHref(path, filters, page - 1)}>
          Previous
        </Link>
      )}
      {page < pages && (
        <Link className="underline" href={pageHref(path, filters, page + 1)}>
          Next
        </Link>
      )}
    </nav>
  );
}

const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export function RecordDate({ value }: { value: string }) {
  return (
    <time dateTime={value} className="whitespace-nowrap">
      {dateFormatter.format(new Date(value))}
    </time>
  );
}
