import { Skeleton, SkeletonContent, TableSkeleton } from "../Skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        Members
      </h1>
      <SkeletonContent>
        <div className="mt-5 grid gap-5">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 space-y-1 sm:max-w-xs">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-11" />
            </div>
            <div className="space-y-1">
              <Skeleton className="h-5 w-12" />
              <Skeleton className="h-11 w-28" />
            </div>
            <Skeleton className="h-11 w-28" />
          </div>
          <TableSkeleton columns={10} />
        </div>
      </SkeletonContent>
    </div>
  );
}
