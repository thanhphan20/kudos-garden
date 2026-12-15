"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import type { ReactNode } from "react";
import { GardenIcon } from "./GardenIcon";

type DialogProps = {
  id: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger?: ReactNode;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  layout?: "side" | "plot" | "center";
  scrim?: boolean;
  className?: string;
  scrimClassName?: string;
  renderHeader?: (title: ReactNode, close: ReactNode) => ReactNode;
  onCloseAutoFocus?: (event: Event) => void;
};

export function Dialog({
  id,
  open,
  onOpenChange,
  trigger,
  title,
  description,
  children,
  layout = "center",
  scrim = layout === "center",
  className = "",
  scrimClassName = "",
  renderHeader,
  onCloseAutoFocus,
}: DialogProps) {
  const titleElement = <RadixDialog.Title>{title}</RadixDialog.Title>;
  const close = (
    <RadixDialog.Close
      id={layout === "plot" ? "plot-x" : undefined}
      className="ib"
      aria-label="Close"
    >
      <GardenIcon name="close" />
    </RadixDialog.Close>
  );

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>}
      <RadixDialog.Portal>
        {scrim && (
          <RadixDialog.Overlay id={`${id}-scrim`} className={`garden-scrim ${scrimClassName}`} />
        )}
        <RadixDialog.Content
          id={id}
          className={`panel-surface garden-dialog ${layout === "center" ? "center-sheet" : layout} ${className}`}
          {...(!description && { "aria-describedby": undefined })}
          onEscapeKeyDown={(event) => {
            if (
              event.target instanceof HTMLElement &&
              event.target.matches('[role="combobox"][aria-expanded="true"]')
            ) {
              event.preventDefault();
            }
          }}
          onCloseAutoFocus={onCloseAutoFocus}
        >
          {renderHeader ? (
            renderHeader(titleElement, close)
          ) : (
            <div className={layout === "side" ? "side-head" : "add-head"}>
              {titleElement}
              {close}
            </div>
          )}
          <div className="body">
            {description && (
              <RadixDialog.Description className="lede">
                {description}
              </RadixDialog.Description>
            )}
            {children}
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
