import { Panel } from "@/components/ui";
import { Skeleton, SkeletonContent } from "../Skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">
        Banners
      </h1>
      <SkeletonContent>
        <Skeleton className="mt-2 h-11 w-full max-w-xl" />
        <div className="mt-6 space-y-3">
          {[0, 1, 2].map((row) => (
            <Panel key={row} className="space-y-3 p-4 sm:p-5">
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-9 w-40" />
            </Panel>
          ))}
        </div>
      </SkeletonContent>
    </div>
  );
}
