import Link from "next/link";
import { requireAdmin } from "@/features/admin/auth";
import { ANIMALS, ANIMAL_STEP, GARDEN_DECOR } from "@/features/garden3d/unlocks";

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

function title(value: string) {
  return value.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase());
}

export default async function OverviewPage() {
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
  const chartMax = Math.max(...weeks.map((week) => week.count), 1);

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

  const totalFlowers = activeKudosResult.count ?? 0;
  const unlockedAnimalCount = Math.min(ANIMALS.length, Math.floor(totalFlowers / ANIMAL_STEP));
  const nextAnimal = ANIMALS[unlockedAnimalCount];
  const nextAnimalAt = nextAnimal ? (unlockedAnimalCount + 1) * ANIMAL_STEP : null;
  const unlockedDecor = GARDEN_DECOR.filter((decor) => totalFlowers >= decor.at);
  const nextDecor = GARDEN_DECOR.find((decor) => totalFlowers < decor.at);
  const hitActivityCap = (activityResult.count ?? 0) > ACTIVITY_SCAN_LIMIT;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-2 text-ink-2">A snapshot of {workspace.name}.</p>
      </header>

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
        <div className="mt-5 grid h-44 grid-cols-12 items-end gap-2" role="img" aria-label={weeks.map((week) => `${week.label}: ${week.count} kudos`).join("; ")}>
          {weeks.map((week) => (
            <div key={week.start.toISOString()} className="flex h-full min-w-0 flex-col items-center justify-end gap-2">
              <span className="text-xs text-ink-2">{week.count}</span>
              <div className="w-full rounded-t-md bg-[var(--accent)]" style={{ height: `${Math.max(week.count ? 8 : 2, (week.count / chartMax) * 100)}%` }} />
              <span className="truncate text-[10px] text-ink-2">{week.label}</span>
            </div>
          ))}
        </div>
        <table className="sr-only">
          <caption>Kudos created per week over the last 12 weeks</caption>
          <thead><tr><th scope="col">Week starting</th><th scope="col">Kudos</th></tr></thead>
          <tbody>{weeks.map((week) => <tr key={week.start.toISOString()}><td>{week.label}</td><td>{week.count}</td></tr>)}</tbody>
        </table>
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
        <h2 className="font-heading text-xl font-semibold">Unlock progress</h2>
        <p className="mt-1 text-sm text-ink-2">Based on {number(totalFlowers)} active kudos.</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {unlockedDecor.map((decor) => <li key={decor.id} className="rounded-xl bg-[var(--surface)] p-3"><span aria-hidden="true">✓ </span>{title(decor.id)} unlocked <span className="text-ink-2">({decor.at})</span></li>)}
          {nextDecor && <li className="rounded-xl bg-[var(--surface)] p-3">Next: {title(nextDecor.id)} at {nextDecor.at} <span className="text-ink-2">({number(nextDecor.at - totalFlowers)} to go)</span></li>}
          {ANIMALS.slice(0, unlockedAnimalCount).map((animal, index) => <li key={animal} className="rounded-xl bg-[var(--surface)] p-3"><span aria-hidden="true">✓ </span>{title(animal)} unlocked <span className="text-ink-2">({(index + 1) * ANIMAL_STEP})</span></li>)}
          {nextAnimal && nextAnimalAt && <li className="rounded-xl bg-[var(--surface)] p-3">Next: {title(nextAnimal)} at {nextAnimalAt} <span className="text-ink-2">({number(nextAnimalAt - totalFlowers)} to go)</span></li>}
          {!nextDecor && !nextAnimal && <li className="rounded-xl bg-[var(--surface)] p-3">All garden unlocks reached.</li>}
        </ul>
      </section>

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

function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return <div className="rounded-2xl border border-[var(--line)] bg-white/70 p-4"><p className="text-sm text-ink-2">{label}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>{detail && <p className="mt-1 text-xs text-ink-2">{detail}</p>}</div>;
}

function TopList({ rows, names, empty }: { rows: [string, number][]; names: Map<string, string>; empty: string }) {
  return rows.length ? <ol className="mt-4 space-y-3">{rows.map(([id, count], index) => <li key={id} className="flex items-center gap-3"><span className="w-6 text-sm text-ink-2">{index + 1}.</span><span className="min-w-0 flex-1 truncate">{names.get(id) ?? "Unknown member"}</span><strong className="tabular-nums">{number(count)}</strong></li>)}</ol> : <p className="mt-4 text-sm text-ink-2">{empty}</p>;
}
