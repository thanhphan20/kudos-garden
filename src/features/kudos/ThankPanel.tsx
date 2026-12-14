"use client";

import {
  useActionState,
  useEffect,
  useId,
  useState,
  type ReactNode,
} from "react";
import { Button, Combobox, Dialog, type ComboboxOption } from "@/components/ui";
import { JoinPrompt } from "@/features/workspace/JoinPrompt";
import { thankAction, type ThankResult } from "./actions";

export type ThankPanelProps = {
  slug: string;
  members: { id: string; display_name: string }[];
  meId: string;
  defaultToId?: string;
};

const kinds = [
  { value: "thanks", label: "Thanks", description: "" },
  {
    value: "kudos",
    label: "Kudos",
    description: "for something worth a cheer",
  },
  {
    value: "shout",
    label: "Shout-out",
    description: "grows a sunflower or a beanstalk, up to 2 a week",
  },
] as const;

export function ThankPanel({
  slug,
  members,
  meId,
  defaultToId,
  defaultOpen = false,
  trigger = <Button>Thank someone</Button>,
}: ThankPanelProps & { defaultOpen?: boolean; trigger?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  const [lastResult, setLastResult] = useState<ThankResult | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [result, submit, pending] = useActionState<
    ThankResult | null,
    FormData
  >(async (_previous, formData) => {
    const next = await thankAction(slug, formData);
    if (next.ok) {
      setOpen(false);
      setShowSuccess(true);
    }
    return next;
  }, null);

  useEffect(() => {
    if (!showSuccess) return;
    const timeout = window.setTimeout(() => setShowSuccess(false), 4000);
    return () => window.clearTimeout(timeout);
  }, [showSuccess]);

  const options = members
    .filter((member) => member.id !== meId)
    .map((member) => ({
      value: member.id,
      label: member.display_name,
    }));

  function changeOpen(next: boolean) {
    if (pending) return;
    if (next) {
      setLastResult(result);
      setShowSuccess(false);
    }
    setOpen(next);
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={changeOpen}
        trigger={trigger}
        title="Thank someone"
        description="Send a flower to someone in your garden."
        className="max-h-[90dvh] overflow-y-auto"
      >
        <div id="thank-panel">
          <ThankForm
            options={options}
            defaultToId={defaultToId}
            submit={submit}
            pending={pending}
            error={
              result && result !== lastResult && !result.ok
                ? result.error
                : undefined
            }
            onCancel={() => changeOpen(false)}
          />
        </div>
      </Dialog>
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-30 flex justify-center px-4"
      >
        {showSuccess && (
          <p className="panel-surface border border-[var(--line)] px-4 py-2 text-sm text-moss shadow-lg">
            Flower sent!
          </p>
        )}
      </div>
    </>
  );
}

export function ThankButton({
  meId,
  ...props
}: Omit<ThankPanelProps, "meId"> & { meId: string | null }) {
  const [asking, setAsking] = useState(false);
  const [justJoined, setJustJoined] = useState(false);
  const button = (onClick?: () => void) => (
    <Button variant="quiet" className="min-h-12 min-w-12 text-xs" onClick={onClick}>
      Thank someone
    </Button>
  );

  // A viewer gives their name once; the panel opens when the refreshed page knows them.
  if (meId === null) {
    return asking ? (
      <JoinPrompt
        onJoined={() => setJustJoined(true)}
        onCancel={() => setAsking(false)}
      />
    ) : (
      button(() => setAsking(true))
    );
  }

  return (
    <ThankPanel
      {...props}
      meId={meId}
      defaultOpen={justJoined}
      trigger={button()}
    />
  );
}

function ThankForm({
  options,
  defaultToId,
  submit,
  pending,
  error,
  onCancel,
}: {
  options: ComboboxOption[];
  defaultToId?: string;
  submit: (formData: FormData) => void;
  pending: boolean;
  error?: string;
  onCancel: () => void;
}) {
  const [toMemberId, setToMemberId] = useState(defaultToId ?? "");
  const [kind, setKind] = useState<(typeof kinds)[number]["value"]>("thanks");
  const [note, setNote] = useState("");
  const fieldId = useId();
  const hasRecipient = options.some((option) => option.value === toMemberId);

  return (
    <form id="thank-form" action={submit} className="space-y-4">
      <fieldset disabled={pending} className="space-y-4">
        <div className="space-y-1">
          <p className="text-sm font-medium">Recipient</p>
          <Combobox
            label="Recipient"
            options={options}
            value={hasRecipient ? toMemberId : undefined}
            onValueChange={setToMemberId}
            placeholder="Choose someone"
            searchPlaceholder="Search by name…"
            emptyMessage="No matching garden members."
            disabled={pending}
          />
          <input
            type="hidden"
            name="toMemberId"
            value={hasRecipient ? toMemberId : ""}
          />
        </div>

        <fieldset className="space-y-1">
          <legend className="mb-1 text-sm font-medium">Kind of thanks</legend>
          {kinds.map(({ value, label, description }) => {
            const labelId = `${fieldId}-${value}`;
            const descriptionId = `${labelId}-description`;

            return (
              <label
                key={value}
                className="flex min-h-10 items-start gap-2 border border-[var(--line)] bg-white px-3 py-2 text-sm"
              >
                <input
                  type="radio"
                  name="kind"
                  value={value}
                  checked={kind === value}
                  onChange={() => setKind(value)}
                  aria-labelledby={labelId}
                  aria-describedby={description ? descriptionId : undefined}
                  className="mt-1 accent-clay"
                />
                <span>
                  <span id={labelId} className="font-medium">
                    {label}
                  </span>
                  {description && (
                    <span id={descriptionId} className="block text-ink-2">
                      {description}
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </fieldset>

        <div className="space-y-1">
          <label
            htmlFor={`${fieldId}-note`}
            className="block text-sm font-medium"
          >
            Note (optional)
          </label>
          <textarea
            id={`${fieldId}-note`}
            name="note"
            rows={2}
            maxLength={80}
            aria-describedby={`${fieldId}-count`}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className="block w-full border border-[var(--line)] bg-white px-3 py-2 text-sm"
          />
          <p
            id={`${fieldId}-count`}
            className="text-right text-xs tabular-nums text-ink-2"
          >
            {note.length} / 80 characters
          </p>
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-alarm">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" disabled={!hasRecipient || pending}>
          {pending ? "Sending…" : "Send flower"}
        </Button>
      </div>
    </form>
  );
}
