"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { Button, Combobox, Dialog, type ComboboxOption } from "@/components/ui";
import { FormHoneypot, useFormSpamCheck } from "@/components/ui/FormSpamCheck";
import { GardenNotice, ThankTrigger } from "@/components/ui/GardenChrome";
import { JoinPrompt } from "@/features/workspace/JoinPrompt";
import type { GardenIsland } from "@/features/garden2d/data";
import { IslandPicker } from "./IslandPicker";
import { thankAction, type ThankResult } from "./actions";

export type ThankPanelProps = {
  slug: string;
  members: { id: string; display_name: string }[];
  meId: string;
  defaultToId?: string;
  islands?: readonly GardenIsland[];
  /** True while the viewer still has to pick a team (see needsIslandPick). */
  needsPick?: boolean;
};

const kinds = [
  { value: "thanks", label: "Thanks", description: "" },
  {
    value: "kudos",
    label: "Kudos",
    description: "For something worth a cheer",
  },
  {
    value: "shout",
    label: "Shout-out",
    description: "Grows a sunflower or a beanstalk. Two a week.",
  },
];

type ThankSubmission = { formData: FormData; drop: boolean };

export function ThankPanel({
  slug,
  members,
  meId,
  defaultToId,
  islands = [],
  needsPick = false,
  defaultOpen = false,
  trigger = <ThankTrigger />,
}: ThankPanelProps & { defaultOpen?: boolean; trigger?: ReactNode }) {
  const router = useRouter();
  const [picked, setPicked] = useState(false);
  return (
    <ThankDialog
      gate={
        needsPick && !picked ? (
          <IslandPicker
            slug={slug}
            islands={islands}
            onDone={() => {
              setPicked(true);
              router.refresh();
            }}
          />
        ) : undefined
      }
      options={members
        .filter((member) => member.id !== meId)
        .map((member) => ({
          value: member.id,
          label: member.display_name,
        }))}
      defaultToId={defaultToId}
      defaultOpen={defaultOpen}
      trigger={trigger}
      plant={async (formData) => {
        const result = await thankAction(slug, formData);
        if (result.ok && slug === "garden") router.refresh();
        return result;
      }}
    />
  );
}

export function ThankButton({
  meId,
  plotName,
  ...props
}: Omit<ThankPanelProps, "meId"> & {
  meId: string | null;
  plotName?: string;
}) {
  const [asking, setAsking] = useState(false);
  const [justJoined, setJustJoined] = useState(false);

  if (!meId) {
    return (
      <Dialog
        id="thank-panel"
        layout="side"
        open={asking}
        onOpenChange={setAsking}
        trigger={<ThankTrigger plotName={plotName} />}
        title="Thank someone"
        description="Tell us your name first, then you can plant a thank-you."
      >
        <JoinPrompt
          onJoined={() => setJustJoined(true)}
          onCancel={() => setAsking(false)}
        />
      </Dialog>
    );
  }

  return (
    <ThankPanel
      {...props}
      meId={meId}
      defaultOpen={justJoined}
      trigger={<ThankTrigger plotName={plotName} />}
    />
  );
}

export function ThankDialog({
  options,
  defaultToId,
  defaultOpen = false,
  trigger,
  plant,
  gate,
  demoClaude = false,
}: {
  options: ComboboxOption[];
  defaultToId?: string;
  defaultOpen?: boolean;
  trigger: ReactNode;
  plant: (formData: FormData) => Promise<ThankResult>;
  /** Shown instead of the form until it goes away (the island picker). */
  gate?: ReactNode;
  demoClaude?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [lastResult, setLastResult] = useState<ThankResult | null>(null);
  const [notice, setNotice] = useState("");
  const [result, submit, pending] = useActionState<
    ThankResult | null,
    ThankSubmission
  >(async (_previous, { formData, drop }) => {
    const next = drop ? { ok: true as const } : await plant(formData).catch(() => ({
      ok: false as const,
      error: "Couldn’t plant it. Check your connection and try again.",
    }));
    if (next.ok) {
      const recipient = options.find(
        (option) => option.value === formData.get("toMemberId"),
      );
      const firstName = recipient?.label.split(/\s+/)[0];
      setOpen(false);
      setNotice(
        firstName
          ? `Planted a flower for ${firstName}. It’s in bloom now.`
          : "Flower planted!",
      );
    }
    return next;
  }, null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 6500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function changeOpen(next: boolean) {
    if (pending) return;
    if (next) {
      setLastResult(result);
      setNotice("");
    }
    setOpen(next);
  }

  return (
    <>
      <Dialog
        id="thank-panel"
        layout="side"
        open={open}
        onOpenChange={changeOpen}
        trigger={trigger}
        title="Thank someone"
      >
        {gate ?? <ThankForm
          options={options}
          defaultToId={defaultToId}
          submit={submit}
          pending={pending}
          error={
            result && result !== lastResult && !result.ok
              ? result.error
              : undefined
          }
          demoClaude={demoClaude}
        />}
      </Dialog>
      {notice && createPortal(<GardenNotice message={notice} />, document.body)}
    </>
  );
}

function ThankForm({
  options,
  defaultToId,
  submit,
  pending,
  error,
  demoClaude,
}: {
  options: ComboboxOption[];
  defaultToId?: string;
  submit: (submission: ThankSubmission) => void;
  pending: boolean;
  error?: string;
  demoClaude: boolean;
}) {
  const [recipientId, setRecipientId] = useState(defaultToId ?? "");
  const [note, setNote] = useState("");
  const [kind, setKind] = useState("thanks");
  const [recipientError, setRecipientError] = useState(false);
  const shouldDrop = useFormSpamCheck();
  const recipient = options.find((option) => option.value === recipientId);

  return (
    <>
      <form
        id="thank-form"
        hidden={pending}
        action={(formData) => submit({ formData, drop: shouldDrop(formData) })}
        onSubmit={(event) => {
          if (recipient) return;
          event.preventDefault();
          setRecipientError(true);
          document.getElementById("t-q")?.focus();
        }}
      >
        <FormHoneypot />
        <p className="lede">
          Their flower blooms as soon as it’s planted.
          {demoClaude && " Claude picks one to suit their plot."}
        </p>
        <span className="label" id="t-who-label">
          Who are you thanking?
        </span>
        <Combobox
          label="Who are you thanking?"
          options={options}
          value={recipient?.value}
          onValueChange={(value) => {
            setRecipientId(value);
            setRecipientError(false);
          }}
          placeholder="Find a teammate"
          emptyMessage="No matching garden members."
        />
        <input type="hidden" name="toMemberId" value={recipient?.value ?? ""} />
        {recipientError && (
          <p className="err" role="alert">
            Choose a teammate.
          </p>
        )}

        <fieldset>
          <legend>How</legend>
          {kinds.map(({ value, label, description }) => (
            <label className="choice" key={value}>
              <input
                type="radio"
                name="kind"
                value={value}
                checked={kind === value}
                aria-label={label}
                aria-describedby={description ? `t-kind-${value}` : undefined}
                onChange={() => setKind(value)}
              />
              <span className="box" aria-hidden="true" />
              <span>
                {label}
                {description && (
                  <span className="sub" id={`t-kind-${value}`}>
                    {description}
                  </span>
                )}
              </span>
            </label>
          ))}
        </fieldset>

        <label htmlFor="t-note">
          What for? <span className="opt">(optional)</span>
        </label>
        <input
          className="field"
          id="t-note"
          name="note"
          type="text"
          maxLength={80}
          autoComplete="off"
          placeholder="the launch checklist"
          aria-describedby="t-note-help t-note-count"
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
        <div className="note-help">
          <p className="help" id="t-note-help">
            Anyone in the garden can read this.
          </p>
          <p className="help" id="t-note-count">
            {note.length} / 80
          </p>
        </div>
        {error && (
          <p className="err" id="t-err" role="alert">
            {error}
          </p>
        )}

        <div className="row stick">
          <Button type="submit" id="t-go">
            Plant a thank-you
          </Button>
        </div>
      </form>
      <div id="thank-working" hidden={!pending}>
        <div className="working">
          <div className="star" aria-hidden="true">
            <svg
              viewBox="0 0 32 32"
              fill="none"
              stroke="var(--clay)"
              strokeWidth="2.6"
              strokeLinecap="round"
            >
              <path d="M16 4v8M16 20v8M4 16h8M20 16h8M7.5 7.5l5.7 5.7M18.8 18.8l5.7 5.7M24.5 7.5l-5.7 5.7M13.2 18.8l-5.7 5.7" />
            </svg>
          </div>
          <div role="status">
            <p id="t-w-text">
              {demoClaude
                ? "Claude is choosing a flower"
                : "Planting a thank-you"}
            </p>
            <p className="sub" id="t-w-sub">
              {recipient
                ? `A flower for ${recipient.label.split(/\s+/)[0]}`
                : ""}
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
