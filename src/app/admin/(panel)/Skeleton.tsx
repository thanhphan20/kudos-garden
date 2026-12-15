import type { ReactNode } from "react";
import { Panel } from "@/components/ui";

export function Skeleton({ className }: { className: string }) {
  return <div className={`bg-[var(--wash)] ${className}`} />;
}

export function SkeletonContent({ children }: { children: ReactNode }) {
  return (
    <div aria-hidden="true" className="motion-safe:animate-pulse">
      {children}
    </div>
  );
}

export function TableSkeleton({ columns }: { columns: number }) {
  return (
    <Panel className="min-w-0 overflow-hidden p-3 sm:p-4">
      <div className="divide-y divide-[var(--line)]">
        {Array.from({ length: 7 }, (_, row) => (
          <div key={row} className="flex min-w-[40rem] gap-4 py-3">
            {Array.from({ length: columns }, (_, column) => (
              <Skeleton key={column} className="h-4 flex-1" />
            ))}
          </div>
        ))}
      </div>
    </Panel>
  );
}
