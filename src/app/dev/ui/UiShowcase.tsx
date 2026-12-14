"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { AskDialog, Button, Dialog, Dock } from "@/components/ui";
import {
  FlowerTooltip,
  GardenNotice,
  GardenTags,
  GardenTitle,
  GardenZoom,
  NoWebGL,
  ThankTrigger,
} from "@/components/ui/GardenChrome";
import { groupKudosByMember, type GardenKudos } from "@/features/garden2d/data";
import { FlowerGlyph } from "@/features/garden2d/FlowerGlyph";
import { ThankDialog } from "@/features/kudos/ThankPanel";
import { AddPersonFields } from "@/features/plots/AddPersonForm";
import { PeoplePanel } from "@/features/plots/PeoplePanel";
import { PlotPanel } from "@/features/plots/PlotPanel";
import { randomFlower, type FlowerKind } from "@/lib/ai/flower";

const palette = ["#f2c14e", "#d9623b", "#4f6a33"];
const names = ["Mina Tran", "Kai Nguyen", "Sam Rivera"];
const initialPeople = names.map((display_name, index) => ({
  id: String(index),
  display_name,
  palette,
  hidden: false,
}));
const weekStart = Date.parse("2026-12-14T00:00:00Z");
const initialKudos = [1, 2, 3, 4, 5].map((seed): GardenKudos => ({
  id: String(seed),
  to_member: seed < 4 ? "0" : "1",
  from_member: seed % 2 ? "2" : "1",
  note: seed === 1 ? "Thanks for catching the last-minute changes." : null,
  flower: randomFlower({ seed, kind: "thanks", palette }),
  created_at: new Date(weekStart + seed * 1000).toISOString(),
}));

function subscribeToResize(onResize: () => void) {
  window.addEventListener("resize", onResize);
  return () => window.removeEventListener("resize", onResize);
}

export default function UiShowcase() {
  const [people, setPeople] = useState(initialPeople);
  const [flowers, setFlowers] = useState(initialKudos);
  const [panel, setPanel] = useState<"people" | "add" | "ask" | null>(null);
  const [plotId, setPlotId] = useState<string>();
  const [paused, setPaused] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [tip, setTip] = useState(false);
  const [noGL, setNoGL] = useState(false);
  const [banner, setBanner] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const width = useSyncExternalStore(
    subscribeToResize,
    () => window.innerWidth,
    () => 390,
  );
  const compact = width <= 560;
  const positions = [
    { x: Math.round(width * (compact ? 0.1 : 0.25)), y: 365 },
    { x: Math.round(width * (compact ? 0.52 : 0.49)), y: compact ? 485 : 445 },
    { x: Math.round(width * (compact ? 0.18 : 0.67)), y: compact ? 605 : 345 },
  ];
  const group = groupKudosByMember(flowers);
  const plot = people.find((person) => person.id === plotId);
  const namesById = new Map(
    people.map((person) => [person.id, person.display_name]),
  );
  const options = people
    .filter((person) => person.id !== "2")
    .map((person) => ({ value: person.id, label: person.display_name }));

  function restoreFocus(event: Event) {
    event.preventDefault();
    opener.current?.focus();
  }

  async function plant(formData: FormData) {
    await new Promise((resolve) => window.setTimeout(resolve, 900));
    const seed = Date.now() >>> 0;
    setFlowers((previous) => [
      ...previous,
      {
        id: crypto.randomUUID(),
        to_member: String(formData.get("toMemberId")),
        from_member: "2",
        note: String(formData.get("note") ?? ""),
        flower: randomFlower({
          seed,
          kind: formData.get("kind") as FlowerKind,
          palette,
        }),
        created_at: new Date().toISOString(),
      },
    ]);
    return { ok: true as const };
  }

  return (
    <main className="min-h-dvh">
      <GardenTitle island="Example garden" />
      <div className="preview-controls" aria-label="Preview controls">
        <Button
          size="sm"
          variant="quiet"
          aria-pressed={banner}
          onClick={() => setBanner(!banner)}
        >
          Error banner
        </Button>
        <Button
          size="sm"
          variant="quiet"
          aria-pressed={noGL}
          onClick={() => setNoGL(!noGL)}
        >
          WebGL fallback
        </Button>
      </div>
      {!noGL && (
        <>
          {positions.map(({ x, y }, index) => (
            <div
              className="preview-bed"
              key={index}
              style={{ left: x, top: y - 89, scale: zoom }}
            >
              {group
                .get(String(index))
                ?.slice(0, 3)
                .map((row, flowerIndex) =>
                  index === 0 && flowerIndex === 0 ? (
                    <button
                      key={row.id}
                      type="button"
                      className="preview-flower"
                      aria-label="Show flower details"
                      aria-describedby={tip ? "tip" : undefined}
                      onFocus={() => setTip(true)}
                      onBlur={() => setTip(false)}
                      onPointerEnter={() => setTip(true)}
                      onPointerLeave={() => setTip(false)}
                      onClick={() => setTip(true)}
                    >
                      <FlowerGlyph flower={row.flower} />
                    </button>
                  ) : (
                    <FlowerGlyph key={row.id} flower={row.flower} />
                  ),
                )}
            </div>
          ))}
          <GardenTags
            tags={initialPeople.map((person, index) => ({
              ...positions[index],
              id: person.id,
              name: person.display_name,
              mine: index === 2,
              accent: palette[index],
              count: group.get(person.id)?.length ?? 0,
              current: plotId === person.id,
            }))}
            onSelect={(id) => {
              opener.current = document.activeElement as HTMLElement;
              setPlotId(id);
            }}
          />
          <FlowerTooltip
            flower={
              tip && !panel && !plot
                ? {
                    x: positions[0].x + 25,
                    y: positions[0].y - 160,
                    name: "Garden flower",
                    from: "Sam Rivera",
                    note: "For the launch checklist",
                  }
                : undefined
            }
          />
        </>
      )}
      <NoWebGL visible={noGL} />
      <GardenZoom
        paused={paused}
        onToggleMotion={() => setPaused(!paused)}
        onZoomIn={() => setZoom((scale) => Math.min(1.7, scale + 0.2))}
        onZoomOut={() => setZoom((scale) => Math.max(0.6, scale - 0.2))}
      />
      <Dock
        peopleOpen={panel === "people"}
        onAll={() => {
          setPanel(null);
          setPlotId(undefined);
          setZoom(1);
        }}
        onPeople={(event) => {
          opener.current = event.currentTarget;
          setPanel("people");
        }}
        onHelp={(event) => {
          opener.current = event.currentTarget;
          setPanel("ask");
        }}
        onMine={(event) => {
          opener.current = event.currentTarget;
          setPlotId("2");
        }}
        onAdd={(event) => {
          opener.current = event.currentTarget;
          setPanel("add");
        }}
        thankButton={
          <ThankDialog
            demoClaude
            options={options}
            trigger={<ThankTrigger />}
            plant={plant}
          />
        }
      />
      <GardenNotice
        banner
        message={
          banner
            ? "Couldn’t plant it. Check your connection and try again."
            : undefined
        }
        action={{ label: "Dismiss", onClick: () => setBanner(false) }}
      />

      <Dialog
        id="people-panel"
        layout="side"
        open={panel === "people"}
        onOpenChange={(open) => {
          if (!open) setPanel(null);
        }}
        title="People"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (!plot && panel !== "add") opener.current?.focus();
        }}
      >
        <PeoplePanel
          members={people}
          meId="2"
          flowersByMember={group}
          onOpenPlot={(id) => {
            setPanel(null);
            setPlotId(id);
          }}
          onAddPerson={() => setPanel("add")}
        />
      </Dialog>
      {plot && (
        <PlotPanel
          key={plot.id}
          member={plot}
          flowers={group.get(plot.id) ?? []}
          namesById={namesById}
          weekStart={weekStart}
          onClose={() => setPlotId(undefined)}
          onCloseAutoFocus={restoreFocus}
          thankButton={
            plot.id !== "2" ? (
              <ThankDialog
                demoClaude
                options={options}
                defaultToId={plot.id}
                trigger={
                  <ThankTrigger plotName={plot.display_name.split(" ")[0]} />
                }
                plant={plant}
              />
            ) : undefined
          }
        />
      )}
      <Dialog
        id="add"
        open={panel === "add"}
        onOpenChange={(open) => {
          if (!open) setPanel(null);
        }}
        title="Add people"
        description="Everyone you add gets a plot straight away, ready for their first thank-you."
        onCloseAutoFocus={restoreFocus}
      >
        <AddPersonFields
          save={async (formData) => {
            const display_name = String(formData.get("name")).trim();
            setPeople((previous) => [
              ...previous,
              { id: crypto.randomUUID(), display_name, palette, hidden: false },
            ]);
            return { error: null };
          }}
          onAdded={() => setPanel(null)}
          onCancel={() => setPanel(null)}
        />
      </Dialog>
      <AskDialog
        open={panel === "ask"}
        onOpenChange={(open) => {
          if (!open) setPanel(null);
        }}
        title="A garden of thanks"
        question="Every thank-you someone gets plants a flower in their plot. It blooms right away."
        onConfirm={() => setPanel(null)}
        onCloseAutoFocus={restoreFocus}
      />
    </main>
  );
}
