import type { ButtonHTMLAttributes, CSSProperties } from "react";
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

type GardenTag = ScreenPosition & {
  id: string;
  name: string;
  count: number;
  accent?: string;
  current?: boolean;
  mine?: boolean;
};

export function GardenTags({
  tags,
  onSelect,
}: {
  tags: GardenTag[];
  onSelect: (id: string) => void;
}) {
  return (
    <div id="tags">
      {tags.map(({ id, name, count, x, y, accent, current, mine }) => (
        <button
          key={id}
          type="button"
          className={current ? "tag on" : "tag"}
          aria-haspopup="dialog"
          onClick={() => onSelect(id)}
          style={{ translate: `${x}px ${y}px` }}
        >
          <PersonAvatar name={name} accent={accent} />
          <span className="nm">{name}</span>
          {mine && <span className="you">You</span>}
          <span className="ct">
            <GardenIcon name="thank" />
            <span className="sr-only">Flowers </span>
            {count}
          </span>
        </button>
      ))}
    </div>
  );
}

export function FlowerTooltip({
  flower,
}: {
  flower?: ScreenPosition & {
    name: string;
    from: string;
    note?: string;
    golden?: boolean;
  };
}) {
  return (
    <div
      id="tip"
      role="tooltip"
      hidden={!flower}
      style={flower ? { translate: `${flower.x}px ${flower.y}px` } : undefined}
    >
      {flower && (
        <>
          <b className={flower.golden ? "gold" : undefined}>{flower.name}</b>
          From {flower.from}
          {flower.note && <span className="q">“{flower.note}”</span>}
        </>
      )}
    </div>
  );
}

export function GardenZoom({
  paused,
  onZoomIn,
  onZoomOut,
  onToggleMotion,
}: {
  paused: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onToggleMotion: () => void;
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
        aria-label={paused ? "Resume motion" : "Pause motion"}
        aria-pressed={paused}
        onClick={onToggleMotion}
      >
        <GardenIcon name={paused ? "play" : "pause"} />
      </button>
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
