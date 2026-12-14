import { create } from "zustand";
import { useSyncExternalStore } from "react";

export type ScreenPoint = {
  /** CSS pixels from the top left of the Garden3D box. */
  x: number;
  y: number;
  /** False when off screen or behind the camera. */
  visible: boolean;
};

export type Garden3DState = {
  /** Head of the flower under the pointer. */
  hovered: (ScreenPoint & { kudosId: string }) | null;
  /** Uses the canvas's keyboard zoom path once a renderer is available. */
  zoom: ((key: "+" | "-") => void) | null;
  /** Makes the lanterns glow for a moment, once the garden has earned them. */
  pulseLanterns: () => void;
};

export const useGarden3DStore = create<Garden3DState>(() => ({
  hovered: null,
  zoom: null,
  pulseLanterns: () => {},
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
