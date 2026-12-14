"use client";

import { Button } from "./Button";
import { Dialog } from "./Dialog";

type AskDialogProps = { open: boolean; onOpenChange: (open: boolean) => void; title?: string; question: React.ReactNode; confirmLabel?: string; cancelLabel?: string; destructive?: boolean; onConfirm: () => void };

export function AskDialog({ open, onOpenChange, title = "Just checking", question, confirmLabel = "Continue", cancelLabel = "Cancel", destructive = false, onConfirm }: AskDialogProps) {
  return <Dialog open={open} onOpenChange={onOpenChange} title={title} description={question} footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>{cancelLabel}</Button><Button variant={destructive ? "danger" : "primary"} onClick={() => { onConfirm(); onOpenChange(false); }}>{confirmLabel}</Button></>}><p className="text-sm text-ink-2">{question}</p></Dialog>;
}
