/** Screen positions for HTML overlays; see the comment atop Garden3D.tsx. */
import { create } from "zustand";
import { useSyncExternalStore } from "react";

export type ScreenPoint = {
  /** CSS pixels from the top left of the Garden3D box. */
  x: number;
  y: number;
  /** World units from the camera: scale or z-order by it. */
  distance: number;
  /** False when off screen or behind the camera. */
  visible: boolean;
};

export type Garden3DState = {
  /** memberId -> front edge of the plot, where a name tag stands. */
  plots: ReadonlyMap<string, ScreenPoint>;
  /** Head of the flower under the pointer. */
  hovered: (ScreenPoint & { kudosId: string; memberId: string }) | null;
  /** Uses the canvas's keyboard zoom path once a renderer is available. */
  zoom: ((key: "+" | "-") => void) | null;
};

export const useGarden3DStore = create<Garden3DState>(() => ({
  plots: new Map(),
  hovered: null,
  zoom: null,
}));

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(reducedMotionQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function useGardenReducedMotion() {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    () => window.matchMedia(reducedMotionQuery).matches,
    () => false,
  );
}
