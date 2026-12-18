import type { BannerMaterial } from "./banner";

export type GardenMember = {
  id: string;
  display_name: string;
  palette: string[];
  hidden: boolean;
  island_id: string;
  island_chosen_at?: string | null;
};

export type GardenIsland = {
  id: string;
  name: string;
  colour: string;
  theme: string;
  created_at: string;
};

export type GardenKudos = {
  id: string;
  to_member: string;
  from_member: string;
  note: string | null;
  flower: unknown;
  created_at: string;
};

export type GardenBannerData = {
  id: string;
  message: string;
  tone: "info" | "success" | "warning";
  link_url: string | null;
  updated_at: string;
  material?: BannerMaterial;
};

export function bannerHref(url: string | null) {
  return url && /^https?:\/\//i.test(url) ? url : null;
}

export function groupKudosByMember(kudos: readonly GardenKudos[]) {
  const grouped = new Map<string, GardenKudos[]>();
  const newestFirst = [...kudos].sort(
    (first, second) =>
      Date.parse(second.created_at) - Date.parse(first.created_at),
  );

  for (const row of newestFirst) {
    const flowers = grouped.get(row.to_member);
    if (flowers) flowers.push(row);
    else grouped.set(row.to_member, [row]);
  }

  return grouped;
}

export function filterByGiver(kudos: readonly GardenKudos[], giverId: string) {
  return giverId ? kudos.filter((row) => row.from_member === giverId) : kudos;
}

export function startOfUtcWeek(date: Date) {
  const monday = new Date(date);
  monday.setUTCHours(0, 0, 0, 0);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return monday.getTime();
}

export function flowerCount(count: number) {
  return `${count} ${count === 1 ? "flower" : "flowers"}`;
}
