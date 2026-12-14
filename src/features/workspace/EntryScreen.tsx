import type { ReactNode } from "react";
import { Panel } from "@/components/ui";

export function EntryScreen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <Panel className="flex w-full max-w-sm flex-col gap-5 p-6">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{title}</h1>
        {children}
      </Panel>
    </main>
  );
}
