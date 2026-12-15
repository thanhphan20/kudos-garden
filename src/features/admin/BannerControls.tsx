"use client";

import { useActionState, useId, useState, type ReactNode } from "react";
import { Button, Dialog } from "@/components/ui";
import {
  BANNER_LIMIT,
  BANNER_MATERIAL_LABELS,
  BANNER_MATERIALS,
  bannerGraphemes,
  type BannerMaterial,
} from "@/features/garden2d/banner";
import { GardenBanner } from "@/features/garden2d/GardenBanner";
import {
  deleteBannerAction,
  makeBannerOnlyActiveAction,
  saveBannerAction,
} from "./bannerActions";
import type { AdminBanner } from "./server";

function localDateTime(value: Date) {
  const wallTime = new Date(
    value.getTime() - value.getTimezoneOffset() * 60_000,
  );
  return wallTime.toISOString().slice(0, 16);
}

function toBannerDate(local: string, original: string | null) {
  if (!local) return null;
  if (original && localDateTime(new Date(original)) === local) return original;
  const date = new Date(local);
  if (Number.isNaN(date.getTime()) || localDateTime(date) !== local)
    return undefined;
  return date.toISOString();
}

export function BannerEditor({ banner }: { banner?: AdminBanner }) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <Dialog
      id={`admin-banner-editor-${id}`}
      open={open}
      onOpenChange={setOpen}
      trigger={
        banner ? (
          <Button size="sm" variant="secondary">
            Edit
          </Button>
        ) : (
          <Button>New banner</Button>
        )
      }
      title={banner ? "Edit banner" : "New banner"}
    >
      {open && <BannerFields banner={banner} close={() => setOpen(false)} />}
    </Dialog>
  );
}

function BannerFields({
  banner,
  close,
}: {
  banner?: AdminBanner;
  close: () => void;
}) {
  const id = useId();
  const [message, setMessage] = useState(banner?.message ?? "");
  const [tone, setTone] = useState<AdminBanner["tone"]>(banner?.tone ?? "info");
  const [material, setMaterial] = useState(banner?.material ?? "straw");
  const [linkUrl, setLinkUrl] = useState(banner?.link_url ?? "");
  const [active, setActive] = useState(banner?.active ?? false);
  const [startsAt, setStartsAt] = useState(() =>
    banner?.starts_at ? localDateTime(new Date(banner.starts_at)) : "",
  );
  const [endsAt, setEndsAt] = useState(() =>
    banner?.ends_at ? localDateTime(new Date(banner.ends_at)) : "",
  );
  const messageLength = bannerGraphemes(message.trim()).length;
  const [error, submit, pending] = useActionState(
    async (_previous: string | null, form: FormData) => {
      const start = toBannerDate(startsAt, banner?.starts_at ?? null);
      const end = toBannerDate(endsAt, banner?.ends_at ?? null);
      if (start === undefined)
        return "Choose a valid start time in your local time zone.";
      if (end === undefined)
        return "Choose a valid end time in your local time zone.";
      form.set("startsAt", start ?? "");
      form.set("endsAt", end ?? "");
      const error = await saveBannerAction(banner?.id, form);
      if (!error) close();
      return error;
    },
    null,
  );

  return (
    <form action={submit}>
      <fieldset disabled={pending} className="min-w-0">
        <label htmlFor={`${id}-message`}>Message</label>
        <input
          id={`${id}-message`}
          className="field"
          name="message"
          maxLength={BANNER_LIMIT}
          required
          value={message}
          onChange={(event) => setMessage(event.target.value.normalize("NFC"))}
          aria-describedby={`${id}-count`}
          aria-invalid={messageLength > BANNER_LIMIT || undefined}
        />
        <p
          id={`${id}-count`}
          className={`mt-1 text-right text-sm tabular-nums ${messageLength > BANNER_LIMIT ? "text-alarm" : "text-ink-2"}`}
        >
          {messageLength} / {BANNER_LIMIT} characters
        </p>

        <label htmlFor={`${id}-material`}>Material</label>
        <select
          id={`${id}-material`}
          name="material"
          className="field"
          value={material}
          onChange={(event) =>
            setMaterial(event.target.value as BannerMaterial)
          }
        >
          {BANNER_MATERIALS.map((option) => (
            <option key={option} value={option}>
              {BANNER_MATERIAL_LABELS[option]}
            </option>
          ))}
        </select>

        <label htmlFor={`${id}-tone`}>Tone</label>
        <select
          id={`${id}-tone`}
          name="tone"
          className="field"
          value={tone}
          onChange={(event) =>
            setTone(event.target.value as AdminBanner["tone"])
          }
        >
          <option value="info">Info</option>
          <option value="success">Success</option>
          <option value="warning">Warning</option>
        </select>

        <label htmlFor={`${id}-link`}>Link URL (optional)</label>
        <input
          id={`${id}-link`}
          className="field"
          name="linkUrl"
          inputMode="url"
          placeholder="https://example.com"
          value={linkUrl}
          onChange={(event) => setLinkUrl(event.target.value)}
        />

        <div className="mt-4 flex min-h-8 items-center gap-2">
          <input
            id={`${id}-active`}
            type="checkbox"
            name="active"
            checked={active}
            onChange={(event) => setActive(event.target.checked)}
          />
          <label htmlFor={`${id}-active`} className="m-0!">
            Active
          </label>
        </div>

        <div className="grid gap-x-3 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor={`${id}-start`}>Starts (optional)</label>
            <input
              id={`${id}-start`}
              type="datetime-local"
              className="field"
              value={startsAt}
              onChange={(event) => setStartsAt(event.target.value)}
              aria-describedby={`${id}-timezone`}
            />
          </div>
          <div className="min-w-0">
            <label htmlFor={`${id}-end`}>Ends (optional)</label>
            <input
              id={`${id}-end`}
              type="datetime-local"
              className="field"
              value={endsAt}
              onChange={(event) => setEndsAt(event.target.value)}
              aria-describedby={`${id}-timezone`}
            />
          </div>
        </div>
        <p id={`${id}-timezone`} className="mt-1 text-sm text-ink-2">
          Times use your device’s time zone.
        </p>
      </fieldset>

      <div className="mt-5 border-t border-[var(--line)] pt-4">
        <h3 className="mb-2 text-sm font-semibold">
          Garden preview · {BANNER_MATERIAL_LABELS[material]}
        </h3>
        <GardenBanner
          preview
          banner={{
            id,
            updated_at: "",
            message: message.trim() || "Your announcement",
            tone,
            link_url: linkUrl.trim(),
          }}
        />
      </div>

      {error && (
        <p role="alert" className="mt-4 text-alarm">
          {error}
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        <Button
          type="submit"
          disabled={
            pending || messageLength < 1 || messageLength > BANNER_LIMIT
          }
        >
          {pending ? "Saving…" : banner ? "Save changes" : "Create banner"}
        </Button>
        <Button variant="secondary" onClick={close} disabled={pending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function ConfirmBannerAction({
  label,
  title,
  description,
  confirmLabel,
  action,
  destructive = false,
}: {
  label: string;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  action: () => Promise<string | null>;
  destructive?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const [error, submit, pending] = useActionState(async () => {
    const error = await action();
    if (!error) setOpen(false);
    return error;
  }, null);

  return (
    <Dialog
      id={`admin-banner-confirm-${id}`}
      open={open}
      onOpenChange={(next) => {
        if (!pending) setOpen(next);
      }}
      trigger={
        <Button size="sm" variant="secondary">
          {label}
        </Button>
      }
      title={title}
      description={description}
    >
      <form action={submit}>
        {error && (
          <p className="mt-3 text-alarm" role="alert">
            {error}
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          <Button
            type="submit"
            variant={destructive ? "danger" : "primary"}
            disabled={pending}
          >
            {pending ? "Working…" : confirmLabel}
          </Button>
          <Button
            variant="secondary"
            onClick={() => setOpen(false)}
            disabled={pending}
          >
            Cancel
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function BannerRowActions({ banner }: { banner: AdminBanner }) {
  return (
    <div className="flex flex-wrap gap-2">
      <BannerEditor banner={banner} />
      <ConfirmBannerAction
        label="Make this the only active banner"
        title="Make this the only active banner?"
        description="This enables the selected banner and turns off every other banner in this garden. The selected banner’s schedule still applies."
        confirmLabel="Make only active"
        action={() => makeBannerOnlyActiveAction(banner.id)}
      />
      <ConfirmBannerAction
        label="Delete"
        title="Delete this banner?"
        description={<>“{banner.message}” will be permanently removed.</>}
        confirmLabel="Delete banner"
        action={() => deleteBannerAction(banner.id)}
        destructive
      />
    </div>
  );
}
