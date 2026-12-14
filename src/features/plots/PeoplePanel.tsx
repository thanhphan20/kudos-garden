"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import {
  flowerCount,
  type GardenKudos,
  type GardenMember,
} from "@/features/garden2d/data";

export function PersonAvatar({ name }: { name: string }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toLocaleUpperCase();

  return (
    <span
      aria-hidden="true"
      className="grid size-10 shrink-0 place-items-center bg-moss/10 font-heading text-sm font-semibold text-moss"
    >
      {initials}
    </span>
  );
}

export function PeoplePanel({
  members,
  flowersByMember,
  onOpenPlot,
  onAddPerson,
}: {
  members: GardenMember[];
  flowersByMember: ReadonlyMap<string, GardenKudos[]>;
  onOpenPlot: (memberId: string) => void;
  onAddPerson: () => void;
}) {
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const results = members.filter((member) =>
    member.display_name.toLowerCase().includes(query),
  );

  return (
    <div id="people-panel" className="space-y-4">
      <label className="block text-sm font-medium">
        Search by name
        <input
          autoFocus
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="mt-1 block min-h-10 w-full border border-[var(--line)] bg-white px-3"
        />
      </label>
      {results.length > 0 ? (
        <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {results.map((member) => (
            <li key={member.id}>
              <Button
                variant="quiet"
                className="w-full !justify-start !gap-3 !px-2 py-2 text-left"
                onClick={() => onOpenPlot(member.id)}
              >
                <PersonAvatar name={member.display_name} />
                <span className="min-w-0 flex-1 wrap-anywhere font-heading font-semibold">
                  {member.display_name}
                </span>
                <span className="shrink-0 text-xs text-ink-2">
                  {flowerCount(flowersByMember.get(member.id)?.length ?? 0)}
                </span>
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p role="status" className="py-4 text-sm text-ink-2">
          {query ? "No people match your search." : "There are no people yet."}
        </p>
      )}
      <Button onClick={onAddPerson}>Add person</Button>
    </div>
  );
}
