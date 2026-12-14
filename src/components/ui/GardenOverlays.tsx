"use client";

import { useMemo } from "react";
import type { GardenKudos, GardenMember } from "@/features/garden2d/data";
import {
  useGarden3DStore,
  useGardenReducedMotion,
} from "@/features/garden3d/store";
import { FlowerSchema } from "@/lib/ai/flower";
import { FlowerTooltip, GardenTags, GardenZoom } from "./GardenChrome";

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export function GardenOverlays({
  members,
  kudos,
  flowersByMember,
  namesById,
  meId,
  selectedId,
  onSelect,
}: {
  members: GardenMember[];
  kudos: GardenKudos[];
  flowersByMember: ReadonlyMap<string, GardenKudos[]>;
  namesById: ReadonlyMap<string, string>;
  meId: string | null;
  selectedId?: string;
  onSelect: (memberId: string, trigger: HTMLButtonElement) => void;
}) {
  const plots = useGarden3DStore((state) => state.plots);
  const hovered = useGarden3DStore((state) => state.hovered);
  const kudosById = useMemo(
    () => new Map(kudos.map((row) => [row.id, row])),
    [kudos],
  );
  const row = hovered?.visible ? kudosById.get(hovered.kudosId) : undefined;
  const flower = useMemo(
    () => row && FlowerSchema.safeParse(row.flower),
    [row],
  );

  const tags = members
    .flatMap((member) => {
      const point = plots.get(member.id);
      if (!point?.visible) return [];
      return [
        {
          ...point,
          id: member.id,
          name: member.display_name,
          count: flowersByMember.get(member.id)?.length ?? 0,
          accent: member.palette?.[0],
          current: selectedId === member.id,
          mine: meId === member.id,
          centered: true,
        },
      ];
    })
    .sort((a, b) => b.distance - a.distance);

  return (
    <>
      <GardenTags tags={tags} onSelect={onSelect} />
      <FlowerTooltip
        flower={
          row && hovered
            ? {
                x: hovered.x,
                y: hovered.y,
                name: flower?.success ? flower.data.species : "Flower",
                from: namesById.get(row.from_member) ?? "Someone",
                date: {
                  value: row.created_at,
                  label: dateFormat.format(new Date(row.created_at)),
                },
                note: row.note ?? undefined,
              }
            : undefined
        }
      />
    </>
  );
}

export function GardenZoomControls({
  paused,
  onToggleMotion,
}: {
  paused: boolean;
  onToggleMotion: () => void;
}) {
  const zoom = useGarden3DStore((state) => state.zoom);
  const reducedMotion = useGardenReducedMotion();
  if (!zoom) return null;
  return (
    <GardenZoom
      paused={paused || reducedMotion}
      reducedMotion={reducedMotion}
      onZoomIn={() => zoom("+")}
      onZoomOut={() => zoom("-")}
      onToggleMotion={onToggleMotion}
    />
  );
}
