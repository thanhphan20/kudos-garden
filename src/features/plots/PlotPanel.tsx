"use client";

import { useState } from "react";
import {
  filterByGiver,
  type GardenKudos,
  type GardenMember,
} from "@/features/garden2d/data";
import { FlowerGlyph } from "@/features/garden2d/FlowerGlyph";
import { PersonAvatar } from "./PeoplePanel";

const formatDate = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});

function focusPlot(element: HTMLDivElement | null) {
  element?.focus();
}

export function PlotPanel({
  member,
  flowers,
  namesById,
  weekStart,
}: {
  member: GardenMember;
  flowers: GardenKudos[];
  namesById: ReadonlyMap<string, string>;
  weekStart: number;
}) {
  const [giverId, setGiverId] = useState("");
  const giverName = (id: string) => namesById.get(id) ?? "Removed person";
  const givers = [...new Set(flowers.map((row) => row.from_member))].sort(
    (first, second) => giverName(first).localeCompare(giverName(second)),
  );
  const visibleFlowers = filterByGiver(flowers, giverId);
  const thisWeek = flowers.filter(
    (row) => Date.parse(row.created_at) >= weekStart,
  ).length;
  const palette = Array.isArray(member.palette)
    ? member.palette.filter(
        (color) =>
          typeof color === "string" &&
          /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(color),
      )
    : [];

  return (
    <section
      id="plot"
      ref={focusPlot}
      tabIndex={-1}
      aria-label={`${member.display_name}'s plot`}
      className="space-y-5 outline-none"
    >
      <div className="flex flex-wrap items-center gap-4">
        <PersonAvatar name={member.display_name} />
        <dl className="flex gap-5">
          <div>
            <dt className="text-xs text-ink-2">Total flowers</dt>
            <dd className="font-heading text-xl font-semibold tabular-nums">
              {flowers.length}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-2">This week</dt>
            <dd className="font-heading text-xl font-semibold tabular-nums">
              {thisWeek}
            </dd>
          </div>
        </dl>
      </div>

      {palette.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <p id="plot-palette-label" className="text-sm font-medium">
            Palette
          </p>
          <ul
            aria-labelledby="plot-palette-label"
            className="flex flex-wrap gap-1"
          >
            {palette.map((color, index) => (
              <li
                key={index}
                title={color}
                className="size-5 border border-ink/20"
                style={{ backgroundColor: color }}
              >
                <span className="sr-only">{color}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {flowers.length === 0 ? (
        <p className="border-t border-[var(--line)] pt-4 text-sm text-ink-2">
          No flowers yet.
        </p>
      ) : (
        <>
          <label className="block border-t border-[var(--line)] pt-4 text-sm font-medium">
            Filter by giver
            <select
              id="plot-givers"
              value={giverId}
              onChange={(event) => setGiverId(event.target.value)}
              className="mt-1 block min-h-10 w-full border border-[var(--line)] bg-white px-3"
            >
              <option value="">All givers</option>
              {givers.map((id) => (
                <option key={id} value={id}>
                  {giverName(id)}
                </option>
              ))}
            </select>
          </label>
          <ul
            aria-label="Received flowers"
            className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-2"
          >
            {visibleFlowers.map((row) => (
              <li
                key={row.id}
                className="min-w-0 space-y-2 border border-[var(--line)] bg-white p-3"
              >
                <div className="grid h-20 place-items-center bg-moss/5">
                  <FlowerGlyph
                    flower={row.flower}
                    className="size-16"
                    decorative={false}
                  />
                </div>
                <div className="wrap-anywhere">
                  <p className="font-semibold">{giverName(row.from_member)}</p>
                  <time
                    dateTime={row.created_at}
                    className="text-xs text-ink-2"
                  >
                    {formatDate.format(new Date(row.created_at))}
                  </time>
                </div>
                {row.note && (
                  <p className="wrap-anywhere text-sm text-ink-2">{row.note}</p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
