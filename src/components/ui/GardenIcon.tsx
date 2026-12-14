const paths = {
  all: "M12 3l4 3.2-4 3.2-4-3.2zM5.5 8.4l4 3.2-4 3.2-4-3.2zM18.5 8.4l4 3.2-4 3.2-4-3.2zM12 13.6l4 3.2-4 3.2-4-3.2z",
  people: "M8.5 6.5h11M8.5 12h11M8.5 17.5h7M4.6 6.5h.1M4.6 12h.1M4.6 17.5h.1",
  help: "M9.2 9.3a2.9 2.9 0 1 1 4.3 2.5c-.9.5-1.5 1.1-1.5 2.1v.6M12 17.6h.01M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z",
  mine: "M12 21s-6.2-6.1-6.2-10.6a6.2 6.2 0 0 1 12.4 0C18.2 14.9 12 21 12 21zM12 12.4a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  add: "M9.5 11a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM3.8 19.4c.5-3.4 2.8-5.5 5.7-5.5 1.5 0 2.8.5 3.8 1.5M18 13.5v6M15 16.5h6",
  thank:
    "M12 20v-8M12 12c0-3.2-2.2-5.3-5.6-5.3 0 3.3 2.1 5.3 5.6 5.3zM12 14.5c0-3 2.1-5 5.4-5 0 3-2 5-5.4 5z",
  close: "M7 7l10 10M17 7L7 17",
  in: "M12 6v12M6 12h12",
  out: "M6 12h12",
  pause: "M9 6.5v11M15 6.5v11",
  play: "M8.5 6v12l9.5-6z",
  // a sun half set, for the time of day
  mood: "M3.5 16.5h17M7 16.5a5 5 0 0 1 10 0M12 6v2.5M5.6 9.6l1.7 1.7M18.4 9.6l-1.7 1.7M7.5 19.8h9",
} as const;

export function GardenIcon({ name }: { name: keyof typeof paths }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
