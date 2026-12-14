"use client";

import { useState, type ReactNode } from "react";
import { Button } from "./Button";
import { Dialog } from "./Dialog";

export function AskDialog({
  open,
  onOpenChange,
  trigger,
  title = "Just checking",
  question,
  input,
  choices,
  confirmLabel = "OK",
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCloseAutoFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger?: ReactNode;
  title?: string;
  question: ReactNode;
  input?: {
    label: string;
    value?: string;
    maxLength?: number;
    required?: boolean;
    help?: string;
  };
  choices?: {
    label: string;
    value?: string;
    options: { value: string; label: string; description?: string }[];
  };
  confirmLabel?: string;
  cancelLabel?: string | null;
  destructive?: boolean;
  onConfirm: (response: {
    input: string | null;
    choice: string | null;
  }) => void;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  const [error, setError] = useState(false);
  return (
    <Dialog
      id="ask"
      open={open}
      onOpenChange={(next) => {
        setError(false);
        onOpenChange(next);
      }}
      trigger={trigger}
      title={title}
      description={question}
      renderHeader={(heading) => heading}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <form
        id="ask-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          const answer = input
            ? String(fields.get("input") ?? "").trim()
            : null;
          const choice = fields.get("choice");
          if (input?.required && !answer) {
            setError(true);
            event.currentTarget.querySelector("input")?.focus();
            return;
          }
          setError(false);
          onConfirm({
            input: answer,
            choice: typeof choice === "string" ? choice : null,
          });
          onOpenChange(false);
        }}
      >
        {input && (
          <div id="ask-field">
            <label htmlFor="ask-input">{input.label}</label>
            <input
              className="field"
              id="ask-input"
              name="input"
              type="text"
              autoComplete="off"
              required={input.required}
              defaultValue={input.value}
              maxLength={input.maxLength ?? 80}
              aria-invalid={error || undefined}
              aria-describedby={
                [input.help && "ask-help", error && "ask-err"]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              onChange={() => setError(false)}
            />
            {input.help && (
              <p className="help" id="ask-help">
                {input.help}
              </p>
            )}
          </div>
        )}
        {choices && (
          <fieldset id="ask-choices">
            <legend className="label">{choices.label}</legend>
            {choices.options.map(({ value, label, description }) => (
              <label className="choice" key={value}>
                <input
                  type="radio"
                  name="choice"
                  value={value}
                  defaultChecked={
                    value === (choices.value ?? choices.options[0]?.value)
                  }
                />
                <span className="box" aria-hidden="true" />
                <span>
                  {label}
                  {description && <span className="sub">{description}</span>}
                </span>
              </label>
            ))}
          </fieldset>
        )}
        {error && (
          <p className="err" id="ask-err" role="alert">
            This can’t be empty.
          </p>
        )}
        <div className="row">
          <Button
            id="ask-go"
            type="submit"
            variant={destructive ? "danger" : "primary"}
          >
            {confirmLabel}
          </Button>
          {cancelLabel && (
            <Button
              id="ask-no"
              variant="quiet"
              onClick={() => {
                setError(false);
                onOpenChange(false);
              }}
            >
              {cancelLabel}
            </Button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
