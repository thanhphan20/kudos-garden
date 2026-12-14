"use client";

import { useRef, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import type { MoodChoice } from "@/features/garden3d/engine/moods";
import { GardenIcon } from "./GardenIcon";

const MOOD_OPTIONS = {
  auto: { label: "Auto", icon: "clock" },
  morning: { label: "Morning", icon: "mood" },
  day: { label: "Day", icon: "sun" },
  dusk: { label: "Dusk", icon: "sunset" },
  night: { label: "Night", icon: "moon" },
} as const satisfies Record<
  MoodChoice,
  { label: string; icon: React.ComponentProps<typeof GardenIcon>["name"] }
>;
const MOOD_CHOICES = Object.keys(MOOD_OPTIONS) as MoodChoice[];

export function MoodPicker({
  mood,
  onChange,
}: {
  mood: MoodChoice;
  onChange: (mood: MoodChoice) => void;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<HTMLButtonElement[]>([]);
  const movedByTab = useRef(false);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        ref={trigger}
        className="ib mood"
        data-manual={mood !== "auto" || undefined}
        aria-label="Time of day"
        aria-haspopup="menu"
        title={`Time of day: ${MOOD_OPTIONS[mood].label}`}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <GardenIcon name="mood" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="mood-menu panel-surface"
          role="menu"
          aria-label="Time of day"
          side="left"
          align="end"
          sideOffset={12}
          collisionPadding={8}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            items.current[MOOD_CHOICES.indexOf(mood)]?.focus();
          }}
          onCloseAutoFocus={(event) => {
            if (movedByTab.current) event.preventDefault();
            movedByTab.current = false;
          }}
        >
          {MOOD_CHOICES.map((value, index) => {
            const { label, icon } = MOOD_OPTIONS[value];
            return (
              <button
                key={value}
                ref={(node) => {
                  if (node) items.current[index] = node;
                }}
                type="button"
                className="mood-option"
                role="menuitemradio"
                aria-checked={value === mood}
                tabIndex={-1}
                onClick={() => {
                  if (value !== mood) onChange(value);
                  setOpen(false);
                }}
                onKeyDown={(event) => {
                  const count = MOOD_CHOICES.length;
                  let next: number;
                  switch (event.key) {
                    case "ArrowDown":
                      next = (index + 1) % count;
                      break;
                    case "ArrowUp":
                      next = (index + count - 1) % count;
                      break;
                    case "Home":
                      next = 0;
                      break;
                    case "End":
                      next = count - 1;
                      break;
                    case "Tab":
                      // Let the browser tab from the trigger's position in the page.
                      movedByTab.current = true;
                      trigger.current?.focus();
                      setOpen(false);
                      return;
                    default:
                      return;
                  }
                  event.preventDefault();
                  items.current[next]?.focus();
                }}
              >
                <GardenIcon name={icon} />
                {label}
                {value === mood && <GardenIcon name="check" />}
              </button>
            );
          })}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
