"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";

export function PlaygroundTabs({ agent }: { agent: string }) {
  const pathname = usePathname();
  const items = [
    { label: "Playground", href: `/dashboard/${agent}/playground` },
    { label: "Chat widget", href: `/dashboard/${agent}/playground/chat-widget` },
  ];
  return (
    <div className="inline-flex items-center gap-0.5 rounded-lg border border-ink-200 bg-white p-0.5">
      {items.map((item) => {
        const active = pathname === item.href;
        return (
          <Button
            key={item.href}
            asChild
            variant="ghost"
            size="sm"
            className={
              active
                ? "h-7 rounded-md bg-ink-100 px-2.5 text-[11px] font-medium text-ink-900 hover:bg-ink-100"
                : "h-7 rounded-md px-2.5 text-[11px] text-ink-500 hover:bg-ink-50"
            }
          >
            <Link href={item.href}>{item.label}</Link>
          </Button>
        );
      })}
    </div>
  );
}
