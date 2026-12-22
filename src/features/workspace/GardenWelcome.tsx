"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useGardenReducedMotion } from "@/features/garden3d/store";
import { FLOWER_GROWTH_MS, WelcomeFlowers } from "./WelcomeFlowers";
import styles from "./garden-welcome.module.css";
import { GardenStartupContext } from "./garden-startup";

const seenKey = "kudos-garden:welcome-seen";
const exitDuration = 480;
let seenThisPage = false;

export function GardenWelcome({ children, fontClassName }: { children: ReactNode; fontClassName: string }) {
  const reduced = useGardenReducedMotion();
  const [state, setState] = useState<"idle" | "welcome" | "leaving" | "done">("idle");
  const lettering = useRef<HTMLDivElement>(null);
  const revealGarden = useCallback(() => {
    setState(current => current === "welcome" ? "leaving" : current);
  }, []);

  useEffect(() => {
    let seen = seenThisPage;
    try {
      seen ||= sessionStorage.getItem(seenKey) === "1";
    } catch {}
    const frame = requestAnimationFrame(() => setState(seen ? "done" : "welcome"));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (state !== "welcome") return;
    // The deadline still reveals the page when the decorative canvas cannot paint.
    const deadline = window.setTimeout(revealGarden, reduced ? 200 : FLOWER_GROWTH_MS + 300);
    return () => window.clearTimeout(deadline);
  }, [state, reduced, revealGarden]);

  useEffect(() => {
    if (state !== "leaving") return;
    seenThisPage = true;
    try {
      sessionStorage.setItem(seenKey, "1");
    } catch {}
    const hide = window.setTimeout(() => setState("done"), reduced ? 0 : exitDuration);
    return () => window.clearTimeout(hide);
  }, [state, reduced]);

  const showing = state === "welcome" || state === "leaving";

  return (
    <>
      <GardenStartupContext value={state === "done"}>
        <div inert={showing}>{children}</div>
      </GardenStartupContext>
      {showing && (
        <section
          className={`${styles.welcome} ${fontClassName}`}
          data-leaving={state === "leaving"}
          style={{ transitionDuration: `${reduced ? 0 : exitDuration}ms` }}
          aria-label="Welcome to Kudos Garden"
        >
          <WelcomeFlowers reduced={reduced} lettering={lettering} onGrown={revealGarden} />
          <div ref={lettering} className={styles.message}>
            <p className={styles.hello}>
              <span className="sr-only">Grow</span>
              {Array.from("GROW", (letter, i) => (
                <span key={i} aria-hidden="true" data-letter style={{ animationDelay: `${i * 65}ms` }}>{letter}</span>
              ))}
            </p>
            <h1 className={styles.title} aria-label="Gratitude grows here.">
              <span data-letter="small">G</span>ra<span data-letter="small">t</span>itude{" "}
              <span><span data-letter="small">g</span>row<span data-letter="small">s</span></span>{" "}
              <span data-letter="small">h</span>ere.
            </h1>
          </div>
        </section>
      )}
    </>
  );
}
