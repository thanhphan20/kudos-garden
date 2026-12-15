import { Skeleton, SkeletonContent } from "./Skeleton";

export function OverviewSkeleton() {
  return (
    <SkeletonContent>
      <div className="space-y-8">
        <Skeleton className="h-5 w-48" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="space-y-2 border border-[var(--line)] p-4"
            >
              <Skeleton className="h-5 w-28 max-w-full" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-4 w-24 max-w-full" />
            </div>
          ))}
        </div>
        <div className="space-y-4 border border-[var(--line)] p-5">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-5 w-96 max-w-full" />
          <div className="grid h-56 grid-cols-12 items-end gap-2 border-b border-[var(--line)]">
            {[45, 55, 35, 65, 50, 75, 65, 55, 70, 85, 60, 45].map(
              (height, index) => (
                <div
                  key={index}
                  className="bg-[var(--wash)]"
                  style={{ height: `${height}%` }}
                />
              ),
            )}
          </div>
          <Skeleton className="mx-auto h-4 w-28" />
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
        <Skeleton className="h-44" />
      </div>
    </SkeletonContent>
  );
}
