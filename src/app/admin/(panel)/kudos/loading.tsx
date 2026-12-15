import { Skeleton, SkeletonContent, TableSkeleton } from "../Skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        Kudos
      </h1>
      <SkeletonContent>
        <div className="mt-5 grid gap-5">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="space-y-1">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-11" />
              </div>
            ))}
          </div>
          <TableSkeleton columns={7} />
        </div>
      </SkeletonContent>
    </div>
  );
}
