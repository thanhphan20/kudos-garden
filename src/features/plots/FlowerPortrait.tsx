"use client";

import { useEffect, useRef, useState } from "react";
import { FlowerGlyph } from "@/features/garden2d/FlowerGlyph";
import type { PortraitSpec } from "@/features/garden3d/portraits";

/** The flower as the garden draws it, rendered once it scrolls into view. */
export function FlowerPortrait({
  id,
  flower,
  spec,
  label,
}: {
  id: string;
  flower: unknown;
  spec: PortraitSpec | null;
  label: string;
}) {
  const box = useRef<HTMLSpanElement>(null);
  // undefined: not drawn yet; null: cannot be drawn, show the glyph.
  const [url, setUrl] = useState<string | null>();

  useEffect(() => {
    if (!spec) return;
    let live = true;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      import("@/features/garden3d/portraits")
        .then((portraits) => portraits.flowerPortrait(id, spec))
        .catch(() => null)
        .then((next) => live && setUrl(next));
    });
    observer.observe(box.current!);
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [id, spec]);

  return (
    <span ref={box} className="grid h-full w-full place-items-center">
      {!spec || url === null ? (
        <FlowerGlyph flower={flower} className="portrait-glyph" decorative={false} />
      ) : url ? (
        // A data URL: nothing for next/image to optimise.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={label} className="h-full w-full object-contain" />
      ) : null}
    </span>
  );
}
