"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import type { ReactNode } from "react";

type DialogProps = { open?: boolean; onOpenChange?: (open: boolean) => void; trigger?: ReactNode; title: ReactNode; description?: ReactNode; children: ReactNode; footer?: ReactNode; className?: string };

export function Dialog({ open, onOpenChange, trigger, title, description, children, footer, className = "" }: DialogProps) {
  return <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
    {trigger && <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>}
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="fixed inset-0 z-40 bg-ink/35 data-[state=open]:animate-in data-[state=closed]:animate-out" />
      <RadixDialog.Content className={`panel-surface fixed left-1/2 top-1/2 z-50 w-[min(92vw,32rem)] -translate-x-1/2 -translate-y-1/2 border border-[var(--line)] p-6 shadow-2xl outline-none max-[560px]:left-0 max-[560px]:top-auto max-[560px]:bottom-0 max-[560px]:w-full max-[560px]:translate-x-0 max-[560px]:translate-y-0 max-[560px]:safe-bottom ${className}`}>
        <RadixDialog.Title className="font-heading text-xl font-semibold">{title}</RadixDialog.Title>
        {description && <RadixDialog.Description className="mt-1 text-sm text-ink-2">{description}</RadixDialog.Description>}
        <div className="mt-5">{children}</div>
        {footer && <div className="mt-6 flex justify-end gap-2">{footer}</div>}
      </RadixDialog.Content>
    </RadixDialog.Portal>
  </RadixDialog.Root>;
}
