import type { MouseEventHandler, ReactNode } from "react";
import { GardenIcon } from "./GardenIcon";

export function Dock({
  onAll,
  onPeople,
  onHelp,
  onMine,
  onAdd,
  peopleOpen,
  thankButton,
}: {
  onAll: MouseEventHandler<HTMLButtonElement>;
  onPeople: MouseEventHandler<HTMLButtonElement>;
  onHelp: MouseEventHandler<HTMLButtonElement>;
  onMine?: MouseEventHandler<HTMLButtonElement>;
  onAdd: MouseEventHandler<HTMLButtonElement>;
  peopleOpen: boolean;
  thankButton?: ReactNode;
}) {
  return (
    <nav id="dock" className="panel-surface" aria-label="Garden">
      <button
        type="button"
        className="ib"
        id="b-all"
        aria-label="Show the whole garden"
        onClick={onAll}
      >
        <GardenIcon name="all" />
      </button>
      <button
        type="button"
        className="ib"
        id="b-people"
        aria-label="People"
        aria-haspopup="dialog"
        aria-expanded={peopleOpen}
        aria-controls={peopleOpen ? "people-panel" : undefined}
        onClick={onPeople}
      >
        <GardenIcon name="people" />
      </button>
      <button
        type="button"
        className="ib"
        id="b-help"
        aria-label="How it works"
        aria-haspopup="dialog"
        onClick={onHelp}
      >
        <GardenIcon name="help" />
      </button>
      {onMine && (
        <button
          type="button"
          className="ib"
          id="b-mine"
          aria-label="Go to your plot"
          aria-haspopup="dialog"
          onClick={onMine}
        >
          <GardenIcon name="mine" />
        </button>
      )}
      <span className="sep" aria-hidden="true" />
      <button
        type="button"
        className="ib word"
        id="b-add"
        aria-label="Add people"
        aria-haspopup="dialog"
        onClick={onAdd}
      >
        <GardenIcon name="add" />
        <span>
          Add<span className="long"> people</span>
        </span>
      </button>
      {thankButton}
    </nav>
  );
}
