import type { ReactNode } from "react";

export type DockItem = { id: string; label: string; icon: ReactNode; onSelect: () => void; active?: boolean; disabled?: boolean };
export function Dock({ items, ariaLabel = "Garden actions", className = "" }: { items: DockItem[]; ariaLabel?: string; className?: string }) {
  return <nav id="dock" aria-label={ariaLabel} className={`safe-bottom fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] ${className}`}><div className="panel-surface flex items-center gap-1 border border-[var(--line)] p-2 shadow-xl">{items.map((item) => <button key={item.id} type="button" disabled={item.disabled} aria-label={item.label} aria-current={item.active ? "page" : undefined} onClick={item.onSelect} className={`flex min-h-12 min-w-12 flex-col items-center justify-center gap-1 px-3 text-xs transition-colors hover:bg-[#f2eee7] disabled:opacity-40 ${item.active ? "text-clay" : "text-ink-2"}`}>{item.icon}<span>{item.label}</span></button>)}</div></nav>;
}
