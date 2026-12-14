"use client";

import { Canvas } from "@react-three/fiber";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Scene from "./Scene";

const REDUCED = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

// three r187 needs WebGL2.
function hasWebGL() {
  return !!document.createElement("canvas").getContext("webgl2");
}

export default function Spike() {
  const [webgl] = useState(hasWebGL);
  const [paused, setPaused] = useState(false);
  const reducedMotion = useSyncExternalStore(subscribe, () => window.matchMedia(REDUCED).matches);
  const animate = !paused && !reducedMotion;
  const fpsRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!animate && fpsRef.current) fpsRef.current.textContent = "idle: renders on demand";
  }, [animate]);

  if (!webgl) {
    return (
      <main id="nogl" className="flex h-dvh items-center justify-center bg-white p-6 text-center text-[#2b2a27]">
        <p className="max-w-sm">
          The garden needs WebGL, which is turned off or unavailable in this browser. Turn on hardware
          acceleration, or try another browser.
        </p>
      </main>
    );
  }

  return (
    <main className="fixed inset-0 bg-white text-[#2b2a27]">
      <div className="absolute inset-0" role="img" aria-label="A floating island with one yellow daisy">
        <Canvas flat dpr={[1, 2]} frameloop={animate ? "always" : "demand"}>
          <Scene animate={animate} reducedMotion={reducedMotion} fpsRef={fpsRef} />
        </Canvas>
      </div>
      <div className="absolute right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] flex items-center gap-3 text-sm">
        <button
          type="button"
          className="border border-[#2b2a27] bg-white/80 px-3 py-2 disabled:opacity-50"
          aria-pressed={paused}
          disabled={reducedMotion}
          onClick={() => setPaused((p) => !p)}
        >
          {reducedMotion ? "Motion off (system setting)" : paused ? "Play motion" : "Pause motion"}
        </button>
        <span ref={fpsRef} className="tabular-nums">
          measuring…
        </span>
      </div>
    </main>
  );
}
