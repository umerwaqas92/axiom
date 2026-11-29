"use client";

import { useState } from "react";

import { Switch } from "@/components/ui/switch";

export function Toggle({
  defaultOn = false,
  label,
}: {
  defaultOn?: boolean;
  label?: string;
  size?: "sm" | "md";
}) {
  const [on, setOn] = useState(defaultOn);

  return <Switch checked={on} onCheckedChange={setOn} aria-label={label} />;
}
