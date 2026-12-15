import Link from "next/link";
import { redirect } from "next/navigation";
import { Panel } from "@/components/ui";
import {
  BannerEditor,
  BannerRowActions,
} from "@/features/admin/BannerControls";
import { requireAdmin } from "@/features/admin/auth";
import { listBanners, type AdminBanner } from "@/features/admin/server";
import "./banner.css";

const PAGE_SIZE = 20;
const formatDate = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

function bannerStatus(banner: AdminBanner, now: number) {
  if (!banner.active)
    return { label: "Off", color: "bg-[var(--wash)] text-ink-2" };
  if (banner.ends_at && Date.parse(banner.ends_at) <= now)
    return { label: "Expired", color: "bg-[var(--wash)] text-ink-2" };
  if (banner.starts_at && Date.parse(banner.starts_at) > now)
    return { label: "Scheduled", color: "bg-clay/10 text-rust" };
  return { label: "Live now", color: "bg-moss/10 text-moss" };
}

function BannerDate({ value }: { value: string | null }) {
  return value ? (
    <time dateTime={value}>{formatDate.format(new Date(value))} UTC</time>
  ) : (
    <span>Any time</span>
  );
}

export default async function AdminBannerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { supabase, workspace } = await requireAdmin();
  const { page: pageParam } = await searchParams;
  const requestedPage =
    typeof pageParam === "string" && /^\d+$/.test(pageParam)
      ? Number(pageParam)
      : 1;
  const page =
    requestedPage > 0 && Number.isSafeInteger(requestedPage * PAGE_SIZE)
      ? requestedPage
      : 1;
  const result = await listBanners(supabase, workspace.id, {
    limit: PAGE_SIZE + 1,
    offset: (page - 1) * PAGE_SIZE,
  });
  if (result.ok && result.data.banners.length === 0 && page > 1)
    redirect("/admin/banner");

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            Banners
          </h1>
          <p className="mt-2 max-w-xl text-ink-2">
            The garden shows at most one banner. If several are live, the most
            recently updated one is shown.
          </p>
        </div>
        <BannerEditor />
      </header>

      {!result.ok ? (
        <p role="alert" className="text-alarm">
          Could not load banners. {result.error}
        </p>
      ) : result.data.banners.length === 0 ? (
        <Panel className="p-5 text-ink-2">No banners yet.</Panel>
      ) : (
        <>
          <ul className="space-y-3" aria-label="Garden banners">
            {result.data.banners.slice(0, PAGE_SIZE).map((banner) => {
              const status = bannerStatus(banner, result.data.asOf);
              return (
                <li key={banner.id}>
                  <Panel
                    className="space-y-3 p-4 sm:p-5"
                    aria-labelledby={`banner-${banner.id}`}
                  >
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span
                        className={`px-2 py-1 font-semibold ${status.color}`}
                      >
                        {status.label}
                      </span>
                      <span className="text-ink-2 capitalize">
                        {banner.tone}
                      </span>
                    </div>
                    <p
                      id={`banner-${banner.id}`}
                      className="text-base font-semibold whitespace-pre-wrap [overflow-wrap:anywhere]"
                    >
                      {banner.message}
                    </p>
                    {banner.link_url && (
                      <p className="text-sm text-ink-2 [overflow-wrap:anywhere]">
                        {banner.link_url}
                      </p>
                    )}
                    <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-2">
                      <div className="flex gap-1.5">
                        <dt className="font-semibold">Starts</dt>
                        <dd>
                          <BannerDate value={banner.starts_at} />
                        </dd>
                      </div>
                      <div className="flex gap-1.5">
                        <dt className="font-semibold">Ends</dt>
                        <dd>
                          <BannerDate value={banner.ends_at} />
                        </dd>
                      </div>
                    </dl>
                    <BannerRowActions banner={banner} />
                  </Panel>
                </li>
              );
            })}
          </ul>
          {(page > 1 || result.data.banners.length > PAGE_SIZE) && (
            <nav
              aria-label="Banner pages"
              className="flex flex-wrap items-center gap-4 text-sm"
            >
              {page > 1 && (
                <Link
                  className="underline"
                  href={
                    page === 2
                      ? "/admin/banner"
                      : `/admin/banner?page=${page - 1}`
                  }
                >
                  Previous page
                </Link>
              )}
              <span className="text-ink-2">Page {page}</span>
              {result.data.banners.length > PAGE_SIZE && (
                <Link
                  className="underline"
                  href={`/admin/banner?page=${page + 1}`}
                >
                  Next page
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
