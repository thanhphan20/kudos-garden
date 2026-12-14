import type { HTMLAttributes, ReactNode } from "react";

export function Panel({ children, className = "", ...props }: HTMLAttributes<HTMLElement> & { children: ReactNode }) {
  return <section className={`panel-surface border border-white/70 ${className}`} {...props}>{children}</section>;
}
