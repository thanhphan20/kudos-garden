"use client";

import {
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import { useGardenStartupReady } from "@/features/workspace/garden-startup";
import { useRouter } from "next/navigation";
import { AskDialog, Dialog, Dock } from "@/components/ui";
import { GardenTitle } from "@/components/ui/GardenChrome";
import { needsIslandPick } from "@/features/kudos/island-picker";
import { ThankButton } from "@/features/kudos/ThankPanel";
import { AddPersonForm } from "@/features/plots/AddPersonForm";
import { PeoplePanel } from "@/features/plots/PeoplePanel";
import { PlotPanel } from "@/features/plots/PlotPanel";
import {
  groupKudosByMember,
  type GardenBannerData,
  type GardenKudos,
  type GardenIsland,
  type GardenMember,
} from "@/features/garden2d/data";
import {
  GardenOverlays,
  GardenZoomControls,
} from "@/components/ui/GardenOverlays";

const Garden3D = dynamic(() => import("@/features/garden3d/Garden3D"), {
  ssr: false,
  loading: () => (
    <p
      role="status"
      className="absolute inset-0 grid place-items-center text-sm"
    >
      Loading garden…
    </p>
  ),
});

type OpenPanel =
  { type: "people" | "add" | "help" } | { type: "plot"; memberId: string };

export function Garden({
  workspaceName,
  slug,
  islands,
  members,
  kudos,
  banner,
  weekStart,
  meId,
  inviteButton,
  joinPrompt,
}: {
  workspaceName: string;
  slug: string;
  islands: GardenIsland[];
  members: GardenMember[];
  kudos: GardenKudos[];
  banner: GardenBannerData | null;
  weekStart: number;
  meId: string | null;
  inviteButton?: ReactNode;
  joinPrompt?: ReactNode;
}) {
  // Scene construction and shader compilation block the main thread. Wait for
  // both the flower animation and the welcome's exit before importing 3D.
  const startupReady = useGardenStartupReady();
  const router = useRouter();
  const [panel, setPanel] = useState<OpenPanel | null>(null);
  const [paused, setPaused] = useState(false);
  const opener = useRef<HTMLElement>(null);
  const openPanel = (event: MouseEvent<HTMLButtonElement>, next: OpenPanel) => {
    opener.current = event.currentTarget;
    setPanel(next);
  };
  const closePanel = () => setPanel(null);
  const selectPlot = (memberId: string, trigger?: HTMLElement) => {
    if (trigger) opener.current = trigger;
    setPanel({ type: "plot", memberId });
  };
  const closeAutoFocus = (event: Event) => {
    event.preventDefault();
    opener.current?.focus();
    if (document.activeElement !== opener.current) {
      document.getElementById("b-people")?.focus();
    }
  };
  const flowersByMember = useMemo(() => groupKudosByMember(kudos), [kudos]);
  const namesById = useMemo(
    () => new Map(members.map((member) => [member.id, member.display_name])),
    [members],
  );
  const gardenMembers = useMemo(
    () => members.filter((member) => !member.hidden),
    [members],
  );
  const plotMember =
    panel?.type === "plot"
      ? members.find((member) => member.id === panel.memberId)
      : undefined;
  const me = members.find((member) => member.id === meId) ?? null;
  const thankProps = {
    slug,
    members: gardenMembers,
    meId,
    islands,
    needsPick: needsIslandPick(me, islands),
  };
  const selectedId = plotMember?.hidden ? undefined : plotMember?.id;

  return (
    <>
      <GardenTitle island={workspaceName} />
      {inviteButton && (
        <div className="garden-invite max-[560px]:bottom-[calc(var(--gb)+108px)]!">
          {inviteButton}
        </div>
      )}

      <main className="fixed inset-0 bg-[var(--garden-loading-paper,var(--paper))]">
        <div
          className={`absolute inset-0 motion-safe:transition-transform motion-safe:duration-500 ${selectedId ? "max-[560px]:-translate-y-[32dvh] min-[561px]:-translate-y-[26dvh]" : ""}`}
        >
          {startupReady ? (
            <Garden3D
              islands={islands}
              members={members}
              kudos={kudos}
              banner={banner}
              selectedId={selectedId}
              onSelectPlot={selectPlot}
              paused={paused}
            />
          ) : (
            <p role="status" className="absolute inset-0 grid place-items-center text-sm">
              Loading garden…
            </p>
          )}
          <GardenOverlays
            kudos={kudos}
            namesById={namesById}
          />
        </div>
        <GardenZoomControls
          paused={paused}
          onToggleMotion={() => setPaused((current) => !current)}
        />
      </main>

      <Dock
        peopleOpen={panel?.type === "people"}
        onAll={closePanel}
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
          onOpenPlot={selectPlot}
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
            onAdded={() => {
              setPanel((current) => (current === panel ? null : current));
              if (slug === "garden") router.refresh();
            }}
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
