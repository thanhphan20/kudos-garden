import { Skeleton, SkeletonContent, TableSkeleton } from "../Skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        Blocked words
      </h1>
      <SkeletonContent>
        <div className="mt-5 grid gap-5">
          <Skeleton className="h-40" />
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 space-y-1 sm:max-w-xs">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-11" />
            </div>
            <Skeleton className="h-11 w-24" />
          </div>
          <TableSkeleton columns={3} />
        </div>
      </SkeletonContent>
    </div>
  );
}
