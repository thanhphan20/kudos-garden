"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Dialog } from "@/components/ui";
import { PersonAvatar } from "@/components/ui/GardenChrome";
import { GardenIcon } from "@/components/ui/GardenIcon";
import {
  filterByGiver,
  flowerCount,
  type GardenKudos,
  type GardenMember,
} from "@/features/garden2d/data";
import { buildModel, flowerSpec } from "@/features/garden3d/model";
import { FlowerPortrait } from "./FlowerPortrait";
import { FlowerSchema } from "@/lib/ai/flower";

const formatDate = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export function PlotPanel({
  member,
  flowers,
  namesById,
  weekStart,
  onClose,
  onCloseAutoFocus,
  thankButton,
}: {
  member: GardenMember;
  flowers: GardenKudos[];
  namesById: ReadonlyMap<string, string>;
  weekStart: number;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
  thankButton?: ReactNode;
}) {
  const [giverId, setGiverId] = useState("");
  const [selectedFlower, setSelectedFlower] = useState("");
  // The garden's own specs, so a portrait matches its flower (golden ones too).
  const specs = useMemo(() => {
    const planted = buildModel(
      [{ ...member, hidden: false }],
      flowers,
      0, // "now" only feeds the month's tally, not the specs
    ).flowerById;
    return new Map(
      flowers.map((row) => [
        row.id,
        planted.get(row.id)?.spec ?? flowerSpec(row.flower),
      ]),
    );
  }, [member, flowers]);
  const giverName = (id: string) => namesById.get(id) ?? "Removed person";
  const counts = new Map<string, number>();
  for (const flower of flowers)
    counts.set(flower.from_member, (counts.get(flower.from_member) ?? 0) + 1);
  const givers = [...counts].sort(
    ([first, firstCount], [second, secondCount]) =>
      secondCount - firstCount ||
      giverName(first).localeCompare(giverName(second)),
  );
  const visibleFlowers = filterByGiver(flowers, giverId);
  const thisWeek = flowers.filter(
    (flower) => Date.parse(flower.created_at) >= weekStart,
  ).length;
  const palette = Array.isArray(member.palette)
    ? member.palette.filter(
        (color) =>
          typeof color === "string" &&
          /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(color),
      )
    : [];

  return (
    <Dialog
      id="plot"
      layout="plot"
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      onCloseAutoFocus={onCloseAutoFocus}
      title={member.display_name}
      renderHeader={(title, close) => (
        <div className="plot-head">
          <PersonAvatar name={member.display_name} accent={palette[0]} />
          <div className="who">
            {title}
            <p className="sub">
              {flowers.length ? flowerCount(flowers.length) : "No flowers yet"}
            </p>
          </div>
          <div className="about">
            <ul className="facts" id="plot-facts">
              <li className="fact">
                <GardenIcon name="thank" />
                <b>{flowers.length}</b>
                <span className="fl">total</span>
              </li>
              <li className="fact">
                <b>{thisWeek}</b>
                <span className="fl">this week</span>
              </li>
            </ul>
            {palette.length > 0 && (
              <div className="pal" id="plot-pal">
                <span id="plot-palette-label">Palette</span>
                <ul className="sws" aria-labelledby="plot-palette-label">
                  {palette.map((color, index) => (
                    <li
                      key={index}
                      className="sw"
                      title={color}
                      style={{ backgroundColor: color }}
                    >
                      <span className="sr-only">{color}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          {thankButton && <div className="actions">{thankButton}</div>}
          {close}
        </div>
      )}
    >
      <section aria-label={`${member.display_name}’s plot`}>
        {givers.length > 0 && (
          <div className="givers" id="plot-givers-wrap">
            <span className="gl" id="plot-givers-label">
              Thanked by
            </span>
            <ul id="plot-givers" aria-labelledby="plot-givers-label">
              {givers.map(([id, count]) => (
                <li key={id}>
                  <button
                    type="button"
                    className="giver"
                    aria-pressed={giverId === id}
                    aria-label={`${giverName(id)}, ${flowerCount(count)}`}
                    onClick={() => setGiverId(giverId === id ? "" : id)}
                  >
                    <PersonAvatar name={giverName(id)} />
                    <span>{giverName(id).split(/\s+/)[0]}</span>
                    <b>{count}</b>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {visibleFlowers.length ? (
          <ul className="flora" id="plot-flora" aria-label="Received flowers">
            {visibleFlowers.map((row) => {
              const flower = FlowerSchema.safeParse(row.flower);
              const species = flower.success ? flower.data.species : "flower";
              return (
                <li key={row.id}>
                  <button
                    type="button"
                    className="bloom"
                    aria-pressed={selectedFlower === row.id}
                    onClick={() =>
                      setSelectedFlower(selectedFlower === row.id ? "" : row.id)
                    }
                  >
                    <span className="art">
                      <FlowerPortrait
                        id={row.id}
                        flower={row.flower}
                        spec={specs.get(row.id) ?? null}
                        label={`${species} flower`}
                      />
                    </span>
                    <span className="txt">
                      <span className="nm capitalize">{species}</span>
                      <span className="from">
                        From {giverName(row.from_member)}
                      </span>
                      <time dateTime={row.created_at} className="when">
                        {formatDate.format(new Date(row.created_at))}
                      </time>
                      {row.note && <span className="q">“{row.note}”</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="more" id="plot-empty">
            Nothing has grown here yet.
          </p>
        )}
      </section>
    </Dialog>
  );
}
