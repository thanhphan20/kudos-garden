import { create } from "zustand";
import { useSyncExternalStore } from "react";
import { parseMoodChoice, type MoodChoice } from "./engine/moods";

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
  /** The viewer's choice of light; "auto" follows their clock. */
  mood: MoodChoice;
};

export const useGarden3DStore = create<Garden3DState>(() => ({
  hovered: null,
  zoom: null,
  pulseLanterns: () => {},
  mood: "auto",
}));

const MOOD_KEY = "kudos-garden:mood";

// Storage can be blocked: the choice then lasts as long as the page.
export function loadMood() {
  try {
    useGarden3DStore.setState({
      mood: parseMoodChoice(localStorage.getItem(MOOD_KEY)),
    });
  } catch {}
}

export function setMood(mood: MoodChoice) {
  useGarden3DStore.setState({ mood });
  try {
    localStorage.setItem(MOOD_KEY, mood);
  } catch {}
}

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
