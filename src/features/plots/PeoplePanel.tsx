"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { GardenIcon } from "@/components/ui/GardenIcon";
import { PersonAvatar } from "@/components/ui/GardenChrome";
import {
  flowerCount,
  type GardenKudos,
  type GardenMember,
} from "@/features/garden2d/data";

export function PeoplePanel({
  members,
  meId,
  flowersByMember,
  onOpenPlot,
  onAddPerson,
}: {
  members: GardenMember[];
  meId?: string | null;
  flowersByMember: ReadonlyMap<string, GardenKudos[]>;
  onOpenPlot: (memberId: string) => void;
  onAddPerson: () => void;
}) {
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const results = members
    .filter((member) => member.display_name.toLowerCase().includes(query))
    .map((member) => ({
      member,
      flowers: flowersByMember.get(member.id)?.length ?? 0,
    }))
    .sort(
      (first, second) =>
        second.flowers - first.flowers ||
        first.member.display_name.localeCompare(second.member.display_name),
    );

  return (
    <>
      <div className="row people-add">
        <Button id="people-add" variant="quiet" size="sm" onClick={onAddPerson}>
          <GardenIcon name="add" />
          Add people
        </Button>
      </div>
      <label htmlFor="people-find" className="sr-only">
        Find someone
      </label>
      <input
        id="people-find"
        className="field"
        type="search"
        placeholder="Find someone"
        autoComplete="off"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <ul className="people" id="people-list">
        {results.map(({ member, flowers }) => (
          <li key={member.id}>
            <button type="button" onClick={() => onOpenPlot(member.id)}>
              <PersonAvatar
                name={member.display_name}
                accent={member.palette?.[0]}
              />
              <span className="n">
                {member.display_name}
                {member.id === meId && " (you)"}
              </span>
              <span className="c">{flowerCount(flowers)}</span>
            </button>
          </li>
        ))}
      </ul>
      {results.length === 0 && (
        <p className="empty" id="people-empty" role="status">
          {query ? "Nobody matches that." : "There are no people yet."}
        </p>
      )}
    </>
  );
}
