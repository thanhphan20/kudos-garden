"use client";

/**
 * The 3D garden: the prototype's drawing (docs/reference/kudos-garden.html)
 * behind a React component. Client only: load it with
 * `dynamic(..., { ssr: false })`. It fills its parent, which must have a height.
 *
 *   <Garden3D members kudos selectedId onSelectPlot onHoverFlower paused />
 *
 * `members` must be in JOIN ORDER (oldest first): a person's lot is their
 * index, so appending keeps every plot still. Hidden members keep their lot as
 * lawn. Pass stable (memoised) `members`/`kudos`; new arrays redraw what changed.
 * Only one garden can be on the page at a time (the drawing shares uniforms).
 *
 * Names are painted on wooden signs in the scene; the hovered or selected plot
 * also gets one HTML tag (name and count) under its sign.
 *
 * The flower tooltip reads `useGarden3DStore` from "./store":
 *   hovered  { kudosId, x, y, visible } | null
 * x/y are CSS pixels inside this component's box; updated at most every 50ms,
 * only when the view, the data or the hovered flower changed.
 * `useGarden3DStore.getState().pulseLanterns()` makes the lanterns glow.
 *
 * Controls: drag to pan, wheel / pinch / double-tap to zoom (the view angle is
 * fixed, as in the prototype). Each plot has a button (visually hidden until
 * focused); with
 * the canvas focused, arrows pan and +/- zoom.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { NoWebGL, PlotTag } from "@/components/ui/GardenChrome";
import {
  bannerHref,
  flowerCount,
  groupKudosByMember,
  type GardenBannerData,
  type GardenKudos,
  type GardenIsland,
  type GardenMember,
} from "../garden2d/data";
import { moodAt } from "./engine/moods";
import { buildModel } from "./model";
import { createStage, type Stage } from "./stage";
import { loadMood, useGarden3DStore, useGardenReducedMotion } from "./store";

const NO_ISLANDS: readonly GardenIsland[] = [];

export type Garden3DProps = {
  islands?: readonly GardenIsland[];
  members: GardenMember[];
  kudos: GardenKudos[];
  banner?: GardenBannerData | null;
  selectedId?: string;
  onSelectPlot: (memberId: string, trigger?: HTMLElement) => void;
  onHoverFlower?: (kudosId: string | null) => void;
  paused?: boolean;
};

export default function Garden3D({
  islands = NO_ISLANDS,
  members,
  kudos,
  banner = null,
  selectedId,
  onSelectPlot,
  onHoverFlower,
  paused = false,
}: Garden3DProps) {
  const host = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [failed, setFailed] = useState(false);
  const reducedMotion = useGardenReducedMotion();
  const mood = useGarden3DStore((state) => state.mood);
  const counts = useMemo(() => groupKudosByMember(kudos), [kudos]);
  const events = useRef({ onSelectPlot, onHoverFlower });
  useEffect(() => {
    events.current = { onSelectPlot, onHoverFlower };
  });

  useEffect(() => {
    loadMood();
    const element = host.current!;
    const probe = document.createElement("canvas").getContext("webgl2", {
      powerPreference: "high-performance",
    });
    if (!probe) {
      queueMicrotask(() => setFailed(true));
      return;
    }
    probe.getExtension("WEBGL_lose_context")?.loseContext();

    try {
      stage.current = createStage(element, tag.current!, {
        onSelectPlot: (id) =>
          events.current.onSelectPlot(
            id,
            element.querySelector("canvas") ?? undefined,
          ),
        onHoverFlower: (id) => events.current.onHoverFlower?.(id),
      });
      // Reuse the engine's center-zoom controls for the overlay buttons.
      useGarden3DStore.setState({
        zoom: (key) =>
          element
            .querySelector("canvas")
            ?.dispatchEvent(new KeyboardEvent("keydown", { key })),
      });
    } catch (error) {
      console.error(error);
      queueMicrotask(() => setFailed(true));
    }
    return () => {
      useGarden3DStore.setState({ zoom: null });
      stage.current?.dispose();
      stage.current = null;
    };
  }, []);

  // Order matters: calm and data are set before the first frame is drawn.
  useEffect(
    () => stage.current?.setCalm(paused || reducedMotion),
    [paused, reducedMotion],
  );
  useEffect(
    () => stage.current?.setData(buildModel(members, kudos, Date.now(), islands)),
    [islands, members, kudos],
  );
  useEffect(() => stage.current?.setBanner(banner), [banner]);
  useEffect(() => stage.current?.select(selectedId ?? null), [selectedId]);
  useEffect(() => {
    const apply = () =>
      stage.current?.setMood(mood === "auto" ? moodAt(new Date()) : mood);
    apply();
    if (mood !== "auto") return;
    // the clock moves on: look again every minute
    const timer = window.setInterval(apply, 60_000);
    return () => window.clearInterval(timer);
  }, [mood]);

  const plots = members.filter((member) => !member.hidden);
  const href = bannerHref(banner?.link_url ?? null);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[var(--garden-loading-paper,var(--paper))] text-ink">
      <div ref={host} className="absolute inset-0" />
      <NoWebGL visible={failed} />
      <PlotTag ref={tag} />
      {banner &&
        (href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener"
            className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-1/2 focus:z-10 focus:w-max focus:max-w-[90%] focus:-translate-x-1/2 focus:border focus:border-ink focus:bg-white focus:px-3 focus:py-2"
          >
            {banner.message}
          </a>
        ) : (
          <p className="sr-only">{banner.message}</p>
        ))}
      <nav aria-label="Garden plots">
        <ul>
          {plots.map((member) => (
            <li key={member.id}>
              <button
                type="button"
                className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-1/2 focus:z-10 focus:-translate-x-1/2 focus:border focus:border-ink focus:bg-white focus:px-3 focus:py-2"
                aria-pressed={member.id === selectedId}
                onClick={(event) =>
                  onSelectPlot(member.id, event.currentTarget)
                }
                onFocus={() => stage.current?.highlight(member.id)}
                onBlur={() => stage.current?.highlight(null)}
              >
                {member.display_name},{" "}
                {flowerCount(counts.get(member.id)?.length ?? 0)}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
