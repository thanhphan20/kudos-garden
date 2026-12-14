"use client";

import {
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { AskDialog, Dialog, Dock, Panel } from "@/components/ui";
import { GardenTitle } from "@/components/ui/GardenChrome";
import { ThankButton } from "@/features/kudos/ThankPanel";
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
  { type: "people" | "add" | "help" } | { type: "plot"; memberId: string };

export function Garden({
  workspaceName,
  slug,
  members,
  kudos,
  weekStart,
  meId,
  inviteButton,
  joinPrompt,
}: {
  workspaceName: string;
  slug: string;
  members: GardenMember[];
  kudos: GardenKudos[];
  weekStart: number;
  meId: string | null;
  inviteButton?: ReactNode;
  joinPrompt?: ReactNode;
}) {
  const [panel, setPanel] = useState<OpenPanel | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const openPanel = (event: MouseEvent<HTMLButtonElement>, next: OpenPanel) => {
    opener.current = event.currentTarget;
    setPanel(next);
  };
  const closePanel = () => setPanel(null);
  const closeAutoFocus = (event: Event) => {
    event.preventDefault();
    opener.current?.focus();
  };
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
  const thankProps = { slug, members: gardenMembers, meId };

  return (
    <>
      <GardenTitle island={workspaceName} />
      {inviteButton && <div className="garden-invite">{inviteButton}</div>}

      <main className={styles.garden}>
        {kudos.length === 0 && (
          <Panel className="mb-5 px-4 py-3 sm:px-5">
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

              return (
                <li key={member.id} className="min-w-0">
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    className={styles.plot}
                    onClick={(event) =>
                      openPanel(event, { type: "plot", memberId: member.id })
                    }
                  >
                    <span className={styles.bed} aria-hidden="true">
                      {flowers.slice(0, 8).map((row) => (
                        <FlowerGlyph
                          key={row.id}
                          flower={row.flower}
                          className={styles.flower}
                        />
                      ))}
                    </span>
                    <span className={styles.tag}>
                      <span className="min-w-0 wrap-anywhere font-semibold">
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

      <Dock
        peopleOpen={panel?.type === "people"}
        onAll={() => {
          closePanel();
          window.scrollTo(0, 0);
        }}
        onPeople={(event) => openPanel(event, { type: "people" })}
        onHelp={(event) => openPanel(event, { type: "help" })}
        onMine={
          meId
            ? (event) => openPanel(event, { type: "plot", memberId: meId })
            : undefined
        }
        onAdd={(event) => openPanel(event, { type: "add" })}
        thankButton={<ThankButton {...thankProps} />}
      />

      <Dialog
        id="people-panel"
        layout="side"
        open={panel?.type === "people"}
        onOpenChange={(open) => {
          if (!open) closePanel();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (!panel || panel.type === "people") opener.current?.focus();
        }}
        title="People"
      >
        <PeoplePanel
          members={members}
          meId={meId}
          flowersByMember={flowersByMember}
          onOpenPlot={(memberId) => setPanel({ type: "plot", memberId })}
          onAddPerson={() => setPanel({ type: "add" })}
        />
      </Dialog>

      {plotMember && (
        <PlotPanel
          key={plotMember.id}
          member={plotMember}
          flowers={flowersByMember.get(plotMember.id) ?? []}
          namesById={namesById}
          weekStart={weekStart}
          onClose={closePanel}
          onCloseAutoFocus={closeAutoFocus}
          thankButton={
            plotMember.id !== meId && !plotMember.hidden ? (
              <ThankButton
                {...thankProps}
                defaultToId={plotMember.id}
                plotName={plotMember.display_name.split(/\s+/)[0]}
              />
            ) : undefined
          }
        />
      )}

      <Dialog
        id="add"
        open={panel?.type === "add"}
        onOpenChange={(open) => {
          if (!open) closePanel();
        }}
        onCloseAutoFocus={closeAutoFocus}
        title="Add people"
        description={
          joinPrompt
            ? "Tell us your name first, then you can add people."
            : "Everyone you add gets a plot straight away, ready for their first thank-you."
        }
      >
        {joinPrompt ?? (
          <AddPersonForm
            slug={slug}
            onCancel={closePanel}
            onAdded={() =>
              setPanel((current) => (current === panel ? null : current))
            }
          />
        )}
      </Dialog>

      <AskDialog
        open={panel?.type === "help"}
        onOpenChange={(open) => {
          if (!open) closePanel();
        }}
        onCloseAutoFocus={closeAutoFocus}
        title="A garden of thanks"
        question="Every thank-you someone gets plants a flower in their plot. It blooms right away."
        confirmLabel="Got it"
        cancelLabel={null}
        onConfirm={closePanel}
      />
    </>
  );
}
