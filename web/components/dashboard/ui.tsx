import type { ReactNode } from "react";

import { Avatar as AvatarPrimitive } from "@/components/ui/avatar";
import { Badge as ShadcnBadge } from "@/components/ui/badge";
import { Card as ShadcnCard } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export { cn };

/* Card ------------------------------------------------------------------ */

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <ShadcnCard className={cn("rounded-2xl border-ink-200/80 bg-white shadow-soft", className)}>{children}</ShadcnCard>;
}

/* Badge ----------------------------------------------------------------- */

const tones = {
  neutral: "border-ink-200 bg-ink-50 text-ink-600",
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warning: "border-amber-200 bg-amber-50 text-amber-700",
  danger: "border-red-200 bg-red-50 text-red-700",
  accent: "border-accent/20 bg-accent-soft text-accent-dark",
  dark: "border-ink-800 bg-ink-900 text-white",
  violet: "border-violet-200 bg-violet-50 text-violet-700",
};

export type Tone = keyof typeof tones;

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <ShadcnBadge
      variant="outline"
      className={cn("gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium", tones[tone], className)}
    >
      {children}
    </ShadcnBadge>
  );
}

/* Layout ---------------------------------------------------------------- */

export function PageHeader({
  title,
  description,
  actions,
  className = "",
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between", className)}>
      <div>
        <h1 className="text-[22px] font-semibold tracking-[-0.03em] text-ink-900">{title}</h1>
        {description && (
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-500">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  trend,
  tone = "neutral",
}: {
  label: string;
  value: string;
  hint?: string;
  trend?: string;
  tone?: "neutral" | "success" | "danger";
}) {
  return (
    <Card className="p-4">
      <p className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-ink-400">{label}</p>
      <div className="mt-2 flex items-end justify-between gap-2">
        <p className="text-[26px] font-semibold leading-none tracking-[-0.04em]">{value}</p>
        {trend && (
          <span
            className={cn(
              "text-[10.5px] font-medium",
              tone === "success" ? "text-emerald-600" : tone === "danger" ? "text-red-600" : "text-ink-400"
            )}
          >
            {trend}
          </span>
        )}
      </div>
      {hint && <p className="mt-1.5 text-[10.5px] text-ink-400">{hint}</p>}
    </Card>
  );
}

/* Primitives ------------------------------------------------------------ */

export function Meter({ value, className = "" }: { value: number; className?: string }) {
  return (
    <Progress
      value={Math.min(100, Math.max(0, value))}
      className={cn("h-1.5 bg-ink-100 [&>div]:bg-ink-900", className)}
    />
  );
}

export function Avatar({
  name,
  className = "",
  tone = "bg-ink-100 text-ink-600",
}: {
  name: string;
  className?: string;
  tone?: string;
}) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <AvatarPrimitive
      className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full text-[9.5px] font-semibold", tone, className)}
    >
      <span>{initials}</span>
    </AvatarPrimitive>
  );
}

export function Divider({ className = "" }: { className?: string }) {
  return <Separator className={cn("h-px w-full bg-ink-200/70", className)} />;
}
