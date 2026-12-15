"use client";

import { useSyncExternalStore } from "react";
import { GardenIcon } from "@/components/ui/GardenIcon";
import type { GardenBannerData } from "./data";

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const storageKey = (banner: GardenBannerData) =>
  `kudos-garden:banner:${banner.id}:${banner.updated_at}`;

/** An announcement in the same white chrome as the other overlays. Dismissed for the session; an edit shows it again. */
export function GardenBanner({
  banner,
  preview = false,
}: {
  banner: GardenBannerData | null;
  preview?: boolean;
}) {
  // The server snapshot says "dismissed", so nothing flashes before the real answer is read.
  const dismissed = useSyncExternalStore(
    subscribe,
    () => {
      if (preview) return false;
      try {
        return banner
          ? sessionStorage.getItem(storageKey(banner)) === "1"
          : true;
      } catch {
        return false;
      }
    },
    () => !preview,
  );
  if (!banner || dismissed) return null;

  const safeLink =
    banner.link_url && /^https?:\/\//i.test(banner.link_url)
      ? banner.link_url
      : null;
  return (
    <aside
      className="garden-banner panel-surface"
      data-tone={banner.tone}
      aria-label="Announcement"
      style={
        preview
          ? {
              position: "static",
              width: "100%",
              minWidth: 0,
              transform: "none",
            }
          : undefined
      }
    >
      <p>
        {banner.message}
        {safeLink && (
          <>
            {" "}
            <a
              href={preview ? undefined : safeLink}
              target={preview ? undefined : "_blank"}
              rel="noopener noreferrer"
            >
              Learn more
            </a>
          </>
        )}
      </p>
      <button
        type="button"
        className="ib"
        aria-label="Dismiss announcement"
        disabled={preview}
        onClick={() => {
          try {
            sessionStorage.setItem(storageKey(banner), "1");
          } catch {}
          listeners.forEach((listener) => listener());
        }}
      >
        <GardenIcon name="close" />
      </button>
    </aside>
  );
}
