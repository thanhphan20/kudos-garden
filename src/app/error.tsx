"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { Button } from "@/components/ui";

export default function AppError({ reset }: { reset: () => void }) {
  const router = useRouter();

  function retry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-8">
      <h1 className="font-heading text-3xl font-semibold">
        Something went wrong
      </h1>
      <Button className="mt-5" onClick={retry}>
        Try again
      </Button>
    </main>
  );
}
