"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Button, Dialog, Panel } from "@/components/ui";
import { AddPersonForm } from "@/features/plots/AddPersonForm";
import { PeoplePanel } from "@/features/plots/PeoplePanel";
import { PlotPanel } from "@/features/plots/PlotPanel";
import {
  flowerCount,
  groupKudosByMember,
  type GardenKudos,
  type GardenMember,
} from "./data";
import { FlowerGlyph } from "./FlowerGlyph";
import styles from "./garden.module.css";

type OpenPanel =
  { type: "people" } | { type: "add" } | { type: "plot"; memberId: string };

export function Garden({
  workspaceName,
  slug,
  members,
  kudos,
  weekStart,
  thankButton,
  joinPrompt,
}: {
  workspaceName: string;
  slug: string;
  members: GardenMember[];
  kudos: GardenKudos[];
  weekStart: number;
  thankButton?: ReactNode;
  /** Shown instead of the add-person form to a viewer who has not joined. */
  joinPrompt?: ReactNode;
}) {
  const [panel, setPanel] = useState<OpenPanel | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const flowersByMember = useMemo(() => groupKudosByMember(kudos), [kudos]);
  const namesById = useMemo(
    () => new Map(members.map((member) => [member.id, member.display_name])),
    [members],
  );
  const gardenMembers = members.filter((member) => !member.hidden);
  const plotMember =
    panel?.type === "plot"
      ? members.find((member) => member.id === panel.memberId)
      : undefined;

  // Plot cells and the Dock share a controlled dialog, so restore the opener explicitly.
  const dialogOpen = panel !== null;
  useEffect(() => {
    const trigger = opener.current;
    if (dialogOpen || !trigger) return;
    const frame = requestAnimationFrame(() => trigger.focus());
    return () => cancelAnimationFrame(frame);
  }, [dialogOpen]);

  return (
    <>
      <main className="mx-auto min-h-dvh max-w-5xl px-4 pt-8 pb-32 sm:px-8 sm:pt-12">
        <header className="mb-7 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-[var(--line)] pb-4">
          <h1 className="wrap-anywhere font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
            {workspaceName}
          </h1>
          <span className="text-sm text-ink-2">
            {gardenMembers.length}{" "}
            {gardenMembers.length === 1 ? "plot" : "plots"}
          </span>
        </header>

        {kudos.length === 0 && (
          <Panel className="mb-5 !border-[var(--line)] px-4 py-3 sm:px-5">
            <h2 className="font-heading font-semibold">No flowers yet</h2>
            <p className="mt-1 text-sm text-ink-2">
              When someone receives a thank-you, a flower will grow in their
              plot.
            </p>
          </Panel>
        )}

        {gardenMembers.length > 0 ? (
          <ul
            id="garden-plots"
            aria-label="Garden plots"
            className={styles.grid}
          >
            {gardenMembers.map((member) => {
              const flowers = flowersByMember.get(member.id) ?? [];
              const preview = flowers.slice(0, 8);

              return (
                <li key={member.id} className="min-w-0">
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={(event) => {
                      opener.current = event.currentTarget;
                      setPanel({ type: "plot", memberId: member.id });
                    }}
                    className={styles.plot}
                  >
                    <span className={styles.bed} aria-hidden="true">
                      {preview.map((row) => (
                        <FlowerGlyph
                          key={row.id}
                          flower={row.flower}
                          className={styles.flower}
                        />
                      ))}
                    </span>
                    <span className={styles.tag}>
                      <span className="min-w-0 wrap-anywhere font-heading text-base font-semibold">
                        {member.display_name}
                      </span>
                      <span className="shrink-0 text-xs text-ink-2">
                        {flowerCount(flowers.length)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-ink-2">
            No visible plots. Open People to find or add someone.
          </p>
        )}
      </main>

      <nav
        id="dock"
        aria-label="Garden actions"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <div className="panel-surface pointer-events-auto flex flex-wrap items-center justify-center gap-2 border border-[var(--line)] p-2">
          {thankButton}
          <Button
            variant="secondary"
            aria-haspopup="dialog"
            onClick={(event) => {
              opener.current = event.currentTarget;
              setPanel({ type: "people" });
            }}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
            >
              <circle cx="8" cy="6" r="2.5" />
              <path d="M2.5 16v-1a4 4 0 0 1 4-4h3a4 4 0 0 1 4 4v1m.5-12a2.5 2.5 0 0 1 0 5m1 2a4 4 0 0 1 2.5 4v1" />
            </svg>
            People
          </Button>
        </div>
      </nav>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open) setPanel(null);
        }}
        className={`${styles.dialog} [&>h2]:pr-16`}
        title={
          panel?.type === "add"
            ? "Add person"
            : (plotMember?.display_name ?? "People")
        }
        description={
          panel?.type === "add" ? (
            joinPrompt
              ? "Tell us your name first; then you can add people."
              : "Add someone by name to give them a plot on your island."
          ) : (
            <span className="sr-only">
              {plotMember
                ? "Received flowers and plot statistics."
                : "Search for someone to open their plot."}
            </span>
          )
        }
      >
        <Button
          size="sm"
          variant="quiet"
          className="absolute top-4 right-4"
          onClick={() => setPanel(null)}
        >
          Close
        </Button>
        {panel?.type === "people" && (
          <PeoplePanel
            members={members}
            flowersByMember={flowersByMember}
            onOpenPlot={(memberId) => setPanel({ type: "plot", memberId })}
            onAddPerson={() => setPanel({ type: "add" })}
          />
        )}
        {panel?.type === "add" && joinPrompt}
        {panel?.type === "add" && !joinPrompt && (
          <AddPersonForm
            slug={slug}
            onCancel={() => setPanel({ type: "people" })}
            onAdded={() =>
              setPanel((current) => (current === panel ? null : current))
            }
          />
        )}
        {plotMember && (
          <PlotPanel
            key={plotMember.id}
            member={plotMember}
            flowers={flowersByMember.get(plotMember.id) ?? []}
            namesById={namesById}
            weekStart={weekStart}
          />
        )}
      </Dialog>
    </>
  );
}
