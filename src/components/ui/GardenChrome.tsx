import type { ButtonHTMLAttributes, CSSProperties } from "react";
import type { MoodChoice } from "@/features/garden3d/engine/moods";
import { Button } from "./Button";
import { GardenIcon } from "./GardenIcon";

export function GardenTitle({ island }: { island?: string }) {
  return (
    <header id="title" className="panel-surface">
      <h1>Kudos Garden</h1>
      {island && (
        <div className="isl">
          <span className="sr-only">Island</span>
          <span className="dd" id="isl">
            <span className="sw" id="isl-sw" aria-hidden="true" />
            <span id="isl-val">{island}</span>
          </span>
        </div>
      )}
      <p id="count">Every thank-you grows a flower.</p>
    </header>
  );
}

export function PersonAvatar({
  name,
  accent,
}: {
  name: string;
  accent?: string;
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toLocaleUpperCase();

  return (
    <span
      className="av"
      aria-hidden="true"
      style={{ "--c": accent } as CSSProperties}
    >
      {initials}
    </span>
  );
}

type ScreenPosition = { x: number; y: number };

/**
 * The hovered or selected plot's name and count. The garden fills it in and
 * moves it each frame; the plot list carries the same words for screen readers.
 */
export function PlotTag({ ref }: { ref: React.Ref<HTMLDivElement> }) {
  return (
    <div
      ref={ref}
      hidden
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 border border-ink bg-white px-2 py-1 text-sm font-semibold whitespace-nowrap text-ink"
    />
  );
}

export function FlowerTooltip({
  flower,
}: {
  flower?: ScreenPosition & {
    name: string;
    from: string;
    date?: { value: string; label: string };
    note?: string;
    golden?: boolean;
  };
}) {
  return (
    <div
      id="tip"
      role="tooltip"
      hidden={!flower}
      style={
        flower
          ? {
              left: `clamp(12px, ${flower.x + 12}px, max(12px, calc(100vw - 312px)))`,
              top: `${flower.y}px`,
              transform:
                flower.y > 160
                  ? "translateY(calc(-100% - 8px))"
                  : "translateY(8px)",
            }
          : undefined
      }
    >
      {flower && (
        <>
          <b className={flower.golden ? "gold" : undefined}>{flower.name}</b>
          From {flower.from}
          {flower.date && (
            <>
              {" "}
              · <time dateTime={flower.date.value}>{flower.date.label}</time>
            </>
          )}
          {flower.note && <span className="q">“{flower.note}”</span>}
        </>
      )}
    </div>
  );
}

const MOOD_LABELS: Record<MoodChoice, string> = {
  auto: "Auto",
  morning: "Morning",
  day: "Day",
  dusk: "Dusk",
  night: "Night",
};

/** The light on the garden: an icon over the browser's own list. */
export function MoodPicker({
  mood,
  onChange,
}: {
  mood: MoodChoice;
  onChange: (mood: MoodChoice) => void;
}) {
  return (
    <label
      className="ib mood"
      data-manual={mood !== "auto" || undefined}
      title={`Time of day: ${MOOD_LABELS[mood]}`}
    >
      <GardenIcon name="mood" />
      <select
        aria-label="Time of day"
        value={mood}
        onChange={(event) => onChange(event.target.value as MoodChoice)}
      >
        {Object.entries(MOOD_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function GardenZoom({
  paused,
  onZoomIn,
  onZoomOut,
  onToggleMotion,
  reducedMotion = false,
  children,
}: {
  paused: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onToggleMotion: () => void;
  reducedMotion?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div
      id="zoom"
      className="panel-surface"
      role="group"
      aria-label="Garden view"
    >
      <button
        type="button"
        className="ib"
        id="b-in"
        aria-label="Zoom in"
        onClick={onZoomIn}
      >
        <GardenIcon name="in" />
      </button>
      <button
        type="button"
        className="ib"
        id="b-out"
        aria-label="Zoom out"
        onClick={onZoomOut}
      >
        <GardenIcon name="out" />
      </button>
      <button
        type="button"
        className="ib"
        id="b-motion"
        aria-label={
          reducedMotion
            ? "Motion paused by system preference"
            : paused
              ? "Resume motion"
              : "Pause motion"
        }
        aria-pressed={paused}
        disabled={reducedMotion}
        onClick={onToggleMotion}
      >
        <GardenIcon name={paused ? "play" : "pause"} />
      </button>
      {children}
    </div>
  );
}

export function NoWebGL({ visible }: { visible: boolean }) {
  return (
    <div id="nogl" className="panel-surface" role="status" hidden={!visible}>
      <p>
        This page draws the garden with WebGL, which this browser has turned
        off.
      </p>
    </div>
  );
}

export function GardenNotice({
  message,
  banner = false,
  action,
}: {
  message?: string;
  banner?: boolean;
  action?: { label: string; onClick: () => void };
}) {
  const id = banner ? "banner" : "toast";
  const button = action && (
    <Button
      id={banner ? undefined : "toast-go"}
      size="sm"
      variant="quiet"
      onClick={action.onClick}
    >
      {action.label}
    </Button>
  );

  return (
    <div id={id} className="panel-surface" hidden={!message}>
      <p
        id={banner ? undefined : "toast-text"}
        role={banner ? "alert" : "status"}
      >
        {message}
      </p>
      {banner && button ? <div className="row">{button}</div> : button}
    </div>
  );
}

export function ThankTrigger({
  ref,
  plotName,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  ref?: React.Ref<HTMLButtonElement>;
  plotName?: string;
}) {
  return (
    <button
      ref={ref}
      type="button"
      id={plotName ? "plot-thank" : "b-thank"}
      className={plotName ? "btn primary small" : "ib add"}
      aria-haspopup="dialog"
      aria-label={plotName ? `Thank ${plotName}` : "Thank someone"}
      {...props}
    >
      {plotName ? (
        `Thank ${plotName}`
      ) : (
        <>
          <GardenIcon name="thank" />
          <span>
            Thank<span className="long"> someone</span>
          </span>
        </>
      )}
    </button>
  );
}
