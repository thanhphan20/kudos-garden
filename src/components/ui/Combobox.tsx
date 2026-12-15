"use client";

import { useRef, useState } from "react";
import { PersonAvatar } from "./GardenChrome";
import { GardenIcon } from "./GardenIcon";

export type ComboboxOption = { value: string; label: string };
type ComboboxProps = {
  options: ComboboxOption[];
  value?: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  emptyMessage: string;
  label: string;
  idPrefix?: string;
  changeLabel?: string;
};

export function Combobox({
  options,
  value,
  onValueChange,
  placeholder,
  emptyMessage,
  label,
  idPrefix = "t",
  changeLabel = "Change recipient",
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const change = useRef<HTMLButtonElement>(null);
  const selected = options.find((option) => option.value === value);
  const matches = options.filter((option) =>
    option.label.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const activeIndex = Math.min(index, matches.length - 1);

  function select(option: ComboboxOption) {
    setOpen(false);
    setQuery("");
    setIndex(0);
    onValueChange(option.value);
    requestAnimationFrame(() => change.current?.focus());
  }

  if (selected) {
    return (
      <div id={`${idPrefix}-who-chip`} className="chip">
        <PersonAvatar name={selected.label} />
        {selected.label}
        <button
          ref={change}
          className="x"
          type="button"
          aria-label={changeLabel}
          onClick={() => {
            onValueChange("");
            requestAnimationFrame(() => input.current?.focus());
          }}
        >
          <GardenIcon name="close" />
        </button>
      </div>
    );
  }

  return (
    <div id={`${idPrefix}-picker`}>
      <input
        id={`${idPrefix}-q`}
        ref={input}
        type="search"
        className="field"
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-label={label}
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={`${idPrefix}-picks`}
        aria-activedescendant={
          open && activeIndex >= 0 ? `${idPrefix}-pick-${activeIndex}` : undefined
        }
        value={query}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(event) => {
          setQuery(event.target.value);
          setIndex(0);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          switch (event.key) {
            case "ArrowDown":
            case "ArrowUp": {
              event.preventDefault();
              const step = event.key === "ArrowDown" ? 1 : -1;
              if (!matches.length) return;
              const next = open
                ? (activeIndex + step + matches.length) % matches.length
                : 0;
              setOpen(true);
              setIndex(next);
              requestAnimationFrame(() =>
                document
                  .getElementById(`${idPrefix}-pick-${next}`)
                  ?.scrollIntoView({ block: "nearest" }),
              );
              break;
            }
            case "Enter":
              if (open && matches[activeIndex]) {
                event.preventDefault();
                select(matches[activeIndex]);
              }
              break;
            case "Escape":
              if (open) {
                event.preventDefault();
                setOpen(false);
              }
              break;
          }
        }}
      />
      <ul
        id={`${idPrefix}-picks`}
        className="picks"
        role="listbox"
        aria-label={label}
        hidden={!open || !matches.length}
        // Keep focus in the input, including while dragging the scrollbar, so the list stays open.
        onMouseDown={(event) => event.preventDefault()}
      >
        {matches.map((option, optionIndex) => (
          <li
            key={option.value}
            id={`${idPrefix}-pick-${optionIndex}`}
            role="option"
            aria-selected={optionIndex === activeIndex}
            onClick={() => select(option)}
          >
            <PersonAvatar name={option.label} />
            {option.label}
          </li>
        ))}
      </ul>
      {open && !matches.length && (
        <p className="empty" role="status">
          {emptyMessage}
        </p>
      )}
    </div>
  );
}
