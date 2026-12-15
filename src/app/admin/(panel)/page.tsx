import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/features/admin/auth";
import { OverviewSkeleton } from "./OverviewSkeleton";

const LOOKBACK_WEEKS = 12;
const RECENT_ACTIVITY_LIMIT = 10;
const ACTIVITY_SCAN_LIMIT = 10_000;

type KudosActivity = {
  id: string;
  from_member: string;
  to_member: string;
  kind: string;
  note: string | null;
  created_at: string;
};

function mondayOf(date: Date) {
  const monday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return monday;
}

function number(value: number) {
  return new Intl.NumberFormat().format(value);
}

export default function OverviewPage() {
  return (
    <>
      <h1 className="mb-2 font-heading text-3xl font-semibold tracking-tight">Overview</h1>
      <Suspense fallback={<OverviewSkeleton />}>
        <OverviewContent />
      </Suspense>
    </>
  );
}

async function OverviewContent() {
  const { supabase, workspace } = await requireAdmin();
  const now = new Date();
  const currentWeek = mondayOf(now);
  const previousWeek = new Date(currentWeek);
  previousWeek.setUTCDate(previousWeek.getUTCDate() - 7);
  const firstWeek = new Date(currentWeek);
  firstWeek.setUTCDate(firstWeek.getUTCDate() - (LOOKBACK_WEEKS - 1) * 7);
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setUTCDate(thirtyDaysAgo.getUTCDate() - 30);

  const [activeKudosResult, membersResult, deletedKudosResult, activityResult] =
    await Promise.all([
      supabase.from("kudos").select("id", { count: "exact", head: true }).eq("workspace_id", workspace.id).is("deleted_at", null),
      // banned_at is not in the client column grant, so member counts come from the admin RPC.
      supabase.rpc("admin_list_members", { p_workspace: workspace.id }),
      supabase.from("kudos").select("id", { count: "exact", head: true }).eq("workspace_id", workspace.id).not("deleted_at", "is", null),
      supabase
        .from("kudos")
        .select("id, from_member, to_member, kind, note, created_at", { count: "exact" })
        .eq("workspace_id", workspace.id)
        .is("deleted_at", null)
        .gte("created_at", firstWeek.toISOString())
        .order("created_at", { ascending: false })
        .limit(ACTIVITY_SCAN_LIMIT),
    ]);

  for (const result of [activeKudosResult, membersResult, deletedKudosResult, activityResult]) {
    if (result.error) {
      const { message, code, details } = result.error;
      throw new Error(`Could not load admin overview: ${message || details || code || "unknown error"}`);
    }
  }
  const liveMembers = ((membersResult.data ?? []) as { hidden: boolean; banned_at: string | null; deleted_at: string | null }[])
    .filter((m) => !m.deleted_at);
  const activeMembers = liveMembers.length;
  const hiddenMembers = liveMembers.filter((m) => m.hidden).length;
  const bannedMembers = liveMembers.filter((m) => m.banned_at).length;

  const activity = (activityResult.data ?? []) as KudosActivity[];
  const currentWeekCount = activity.filter((row) => new Date(row.created_at) >= currentWeek).length;
  const previousWeekCount = activity.filter((row) => {
    const date = new Date(row.created_at);
    return date >= previousWeek && date < currentWeek;
  }).length;
  const change = currentWeekCount - previousWeekCount;
  const changePercent = previousWeekCount === 0 ? null : Math.round((change / previousWeekCount) * 100);

  const weeks = Array.from({ length: LOOKBACK_WEEKS }, (_, index) => {
    const start = new Date(firstWeek);
    start.setUTCDate(start.getUTCDate() + index * 7);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 7);
    return {
      start,
      label: new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", timeZone: "UTC" }).format(start),
      count: activity.filter((row) => {
        const date = new Date(row.created_at);
        return date >= start && date < end;
      }).length,
    };
  });
  const recent = activity
    .filter((row) => new Date(row.created_at) >= firstWeek)
    .slice(0, RECENT_ACTIVITY_LIMIT);
  const thirtyDayKudos = activity.filter((row) => new Date(row.created_at) >= thirtyDaysAgo);
  const receivers = new Map<string, number>();
  const givers = new Map<string, number>();
  for (const row of thirtyDayKudos) {
    receivers.set(row.to_member, (receivers.get(row.to_member) ?? 0) + 1);
    givers.set(row.from_member, (givers.get(row.from_member) ?? 0) + 1);
  }
  const topIds = [...new Set([...receivers.keys(), ...givers.keys(), ...recent.flatMap((row) => [row.from_member, row.to_member])])];
  const namesResult = topIds.length
    ? await supabase.from("members").select("id, display_name").eq("workspace_id", workspace.id).in("id", topIds)
    : { data: [], error: null };
  if (namesResult.error) throw new Error(`Could not load member names: ${namesResult.error.message}`);
  const names = new Map((namesResult.data ?? []).map((member) => [member.id, member.display_name]));
  const rankings = (counts: Map<string, number>) =>
    [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || (names.get(a[0]) ?? "").localeCompare(names.get(b[0]) ?? ""))
      .slice(0, 5);

  const hitActivityCap = (activityResult.count ?? 0) > ACTIVITY_SCAN_LIMIT;

  return (
    <div className="space-y-8">
      <p className="text-ink-2">A snapshot of {workspace.name}.</p>

      <section aria-label="Garden statistics" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Active kudos" value={number(activeKudosResult.count ?? 0)} />
        <Stat label="Kudos this week" value={number(currentWeekCount)} detail={`${change >= 0 ? "+" : ""}${number(change)} vs last week${changePercent === null ? "" : ` (${changePercent >= 0 ? "+" : ""}${changePercent}%)`}`} />
        <Stat label="Active members" value={number(activeMembers)} />
        <Stat label="Banned / hidden" value={`${number(bannedMembers)} / ${number(hiddenMembers)}`} detail="Banned / hidden members" />
        <Stat label="Deleted, awaiting purge" value={number(deletedKudosResult.count ?? 0)} />
      </section>

      <section className="rounded-2xl border border-[var(--line)] bg-white/70 p-5">
        <h2 className="font-heading text-xl font-semibold">Kudos per week</h2>
        <p className="mt-1 text-sm text-ink-2">Active kudos created in each week, including this week to date.</p>
        <WeeklyChart weeks={weeks} />
        {hitActivityCap && <p className="mt-3 text-xs text-ink-2">Chart, weekly change and top lists use the newest 10,000 active kudos in this period.</p>}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-[var(--line)] bg-white/70 p-5">
          <h2 className="font-heading text-xl font-semibold">Top receivers</h2>
          <p className="mt-1 text-sm text-ink-2">Last 30 days</p>
          <TopList rows={rankings(receivers)} names={names} empty="No kudos in the last 30 days." />
        </section>
        <section className="rounded-2xl border border-[var(--line)] bg-white/70 p-5">
          <h2 className="font-heading text-xl font-semibold">Top givers</h2>
          <p className="mt-1 text-sm text-ink-2">Last 30 days</p>
          <TopList rows={rankings(givers)} names={names} empty="No kudos in the last 30 days." />
        </section>
      </div>

      <section className="rounded-2xl border border-[var(--line)] bg-white/70 p-5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-heading text-xl font-semibold">Recent activity</h2>
          <Link className="text-sm underline" href="/admin/kudos">Manage kudos</Link>
        </div>
        {recent.length ? <ul className="mt-4 divide-y divide-[var(--line)]">
          {recent.map((row) => <li key={row.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 text-sm">
            <span><strong>{names.get(row.from_member) ?? "Unknown member"}</strong> sent {row.kind} to <strong>{names.get(row.to_member) ?? "Unknown member"}</strong>{row.note ? <span className="text-ink-2"> — “{row.note}”</span> : null}</span>
            <time className="shrink-0 text-ink-2" dateTime={row.created_at}>{new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(row.created_at))}</time>
          </li>)}
        </ul> : <p className="mt-4 text-sm text-ink-2">No recent kudos.</p>}
      </section>
    </div>
  );
}

function WeeklyChart({ weeks }: { weeks: { start: Date; label: string; count: number }[] }) {
  const width = 760;
  const left = 70;
  const right = width - 12;
  const top = 14;
  const baseline = 190;
  const plotHeight = baseline - top;
  const slotWidth = (right - left) / weeks.length;
  const barWidth = slotWidth * 0.62;
  const tickCount = 4;
  const tickStep = Math.max(1, Math.ceil(Math.max(...weeks.map((week) => week.count)) / tickCount));
  const chartMax = tickCount * tickStep;
  const weekDate = new Intl.DateTimeFormat(undefined, { dateStyle: "long", timeZone: "UTC" });

  return (
    <>
      <div className="mt-5 overflow-x-auto" role="region" aria-label="Weekly kudos chart" tabIndex={0}>
        <svg aria-hidden="true" viewBox={`0 0 ${width} 245`} className="block w-full min-w-[40rem]">
          <text x="16" y="102" transform="rotate(-90 16 102)" textAnchor="middle" className="fill-ink-2 text-sm font-semibold">
            Kudos
          </text>
          {Array.from({ length: tickCount + 1 }, (_, index) => {
            const y = baseline - (index / tickCount) * plotHeight;
            return (
              <g key={index}>
                <line x1={left} x2={right} y1={y} y2={y} stroke="var(--line)" />
                <text x={left - 8} y={y} textAnchor="end" dominantBaseline="central" className="fill-ink-2 text-xs tabular-nums">
                  {number(index * tickStep)}
                </text>
              </g>
            );
          })}
          <path d={`M ${left} ${top} V ${baseline} H ${right}`} fill="none" stroke="var(--field)" />
          {weeks.map((week, index) => {
            const x = left + index * slotWidth;
            const center = x + slotWidth / 2;
            const height = (week.count / chartMax) * plotHeight;
            return (
              <g key={week.start.toISOString()} className="group">
                <title>{`Week of ${weekDate.format(week.start)} · ${number(week.count)} kudos`}</title>
                <rect x={x} y={top} width={slotWidth} height={plotHeight} fill="transparent" />
                <rect x={center - barWidth / 2} y={baseline - height} width={barWidth} height={height} className="fill-moss group-hover:fill-rust" />
                <text x={center} y={baseline + 19} textAnchor="middle" className="fill-ink-2 text-xs">
                  {week.label}
                </text>
              </g>
            );
          })}
          <text x={(left + right) / 2} y="235" textAnchor="middle" className="fill-ink-2 text-sm font-semibold">
            Week starting (UTC)
          </text>
        </svg>
      </div>
      <table className="sr-only">
        <caption>Kudos created per week over the last 12 weeks</caption>
        <thead><tr><th scope="col">Week starting (UTC)</th><th scope="col">Kudos</th></tr></thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week.start.toISOString()}><th scope="row">{weekDate.format(week.start)}</th><td>{number(week.count)}</td></tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return <div className="rounded-2xl border border-[var(--line)] bg-white/70 p-4"><p className="text-sm text-ink-2">{label}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>{detail && <p className="mt-1 text-xs text-ink-2">{detail}</p>}</div>;
}

function TopList({ rows, names, empty }: { rows: [string, number][]; names: Map<string, string>; empty: string }) {
  return rows.length ? <ol className="mt-4 space-y-3">{rows.map(([id, count], index) => <li key={id} className="flex items-center gap-3"><span className="w-6 text-sm text-ink-2">{index + 1}.</span><span className="min-w-0 flex-1 truncate">{names.get(id) ?? "Unknown member"}</span><strong className="tabular-nums">{number(count)}</strong></li>)}</ol> : <p className="mt-4 text-sm text-ink-2">{empty}</p>;
}
