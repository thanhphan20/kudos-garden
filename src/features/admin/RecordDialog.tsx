"use client";

import { useId, type ComponentProps } from "react";
import { Dialog } from "@/components/ui";

export function RecordDialog(
  props: Omit<
    ComponentProps<typeof Dialog>,
    "id" | "className" | "scrimClassName" | "renderHeader"
  >,
) {
  const id = useId();
  return (
    <Dialog
      {...props}
      id={id}
      className="fixed inset-x-4 top-1/2 z-30 mx-auto max-h-[calc(100dvh_-_2rem)] max-w-lg -translate-y-1/2 overflow-y-auto p-5"
      scrimClassName="fixed inset-0 z-20 bg-black/35"
      renderHeader={(title, close) => (
        <div className="mb-3 flex items-center justify-between gap-3 font-heading text-xl font-semibold">
          {title}
          {close}
        </div>
      )}
    />
  );
}
