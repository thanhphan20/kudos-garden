"use client";

import * as Popover from "@radix-ui/react-popover";
import { Command, defaultFilter } from "cmdk";
import { useState } from "react";

export type ComboboxOption = { value: string; label: string; keywords?: string };
type ComboboxProps = { options: ComboboxOption[]; value?: string; onValueChange: (value: string) => void; placeholder?: string; searchPlaceholder?: string; emptyMessage?: string; label: string; disabled?: boolean };

export function Combobox({ options, value, onValueChange, placeholder = "Select…", searchPlaceholder = "Search…", emptyMessage = "No results found.", label, disabled }: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);
  return <Popover.Root open={open} onOpenChange={setOpen}>
    <Popover.Trigger asChild><button type="button" disabled={disabled} aria-label={label} aria-expanded={open} className="inline-flex min-h-10 w-full items-center justify-between border border-[var(--line)] bg-white px-3 text-left text-sm hover:bg-[#f8f6f2] disabled:opacity-50"><span className={selected ? "text-ink" : "text-ink-2"}>{selected?.label ?? placeholder}</span><svg aria-hidden="true" viewBox="0 0 16 16" className="ml-3 size-4" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="m5 6 3-3 3 3M5 10l3 3 3-3" /></svg></button></Popover.Trigger>
    <Popover.Portal><Popover.Content sideOffset={4} align="start" className="panel-surface z-50 w-[var(--radix-popover-trigger-width)] border border-[var(--line)] p-1 shadow-xl" onOpenAutoFocus={(event) => event.preventDefault()}>
      <Command
        label={label}
        className="w-full"
        filter={(_value, search, [name = "", ...keywords] = []) => defaultFilter(name, search, keywords)}
      >
        <Command.Input autoFocus placeholder={searchPlaceholder} className="h-10 w-full border-b border-[var(--line)] bg-transparent px-3 text-sm outline-none placeholder:text-ink-2" />
        <Command.List className="max-h-60 overflow-y-auto p-1">
          <Command.Empty className="px-3 py-6 text-center text-sm text-ink-2">{emptyMessage}</Command.Empty>
          {options.map((option) => (
            <Command.Item
              key={option.value}
              value={option.value}
              keywords={option.keywords ? [option.label, option.keywords] : [option.label]}
              onSelect={() => { onValueChange(option.value); setOpen(false); }}
              className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm aria-selected:bg-[#f2eee7]"
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" className={`size-4 ${value === option.value ? "opacity-100" : "opacity-0"}`} fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m3 8 3 3 7-7" /></svg>
              {option.label}
            </Command.Item>
          ))}
        </Command.List>
      </Command>
    </Popover.Content></Popover.Portal>
  </Popover.Root>;
}
