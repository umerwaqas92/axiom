"use client";

import type * as React from "react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/**
 * Dashboard dialog replacement built on shadcn `Sheet`: forms and detail views
 * slide in from the right edge, and take the full width on phones.
 */
const Panel = Sheet;

function PanelContent({
  className,
  onOpenAutoFocus,
  ...props
}: React.ComponentProps<typeof SheetContent>) {
  return (
    <SheetContent
      side="right"
      overlayClassName="bg-ink-900/35"
      className={cn(
        "flex w-full flex-col gap-4 overflow-y-auto p-6 sm:max-w-[460px]",
        className,
      )}
      onOpenAutoFocus={(event) => {
        // Radix would focus the close button and paint a blue focus ring.
        // Put the caret in the first field instead.
        const content = event.currentTarget as HTMLElement;
        const field = content.querySelector<HTMLElement>(
          "input:not([type='hidden']), textarea, select",
        );
        event.preventDefault();
        if (field) {
          field.focus();
        } else {
          content.setAttribute("tabindex", "-1");
          content.focus();
        }
      }}
      {...props}
    />
  );
}

function PanelHeader({
  className,
  ...props
}: React.ComponentProps<typeof SheetHeader>) {
  // Leave room for the sheet's close button in the top-right corner.
  return <SheetHeader className={cn("pr-8", className)} {...props} />;
}

const PanelTitle = SheetTitle;
const PanelDescription = SheetDescription;
const PanelFooter = SheetFooter;

export {
  Panel,
  PanelContent,
  PanelDescription,
  PanelFooter,
  PanelHeader,
  PanelTitle,
};
