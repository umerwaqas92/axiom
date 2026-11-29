"use client";

import { useState } from "react";
import { Check } from "@/components/icons";
import { Button } from "@/components/ui/button";

const plans = [
  {
    name: "Starter",
    monthly: 49,
    yearly: 39,
    features: ["1 agent", "700 credits", "Chat + email", "2 seats"],
  },
  {
    name: "Growth",
    monthly: 199,
    yearly: 159,
    features: ["4,000 credits", "Actions + procedures", "Voice + WhatsApp", "Unlimited seats"],
    popular: true,
  },
  {
    name: "Scale",
    monthly: 599,
    yearly: 479,
    features: ["15,000 credits", "Advanced analytics", "SSO + custom roles", "Priority support"],
  },
];

export function BillingPlans() {
  const [yearly, setYearly] = useState(true);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[11.5px] font-medium">Upgrade</p>
        <div className="flex rounded-lg border border-ink-200 bg-white p-0.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setYearly(false)}
            className={`h-auto hover:bg-transparent rounded-md px-2.5 py-1 text-[9.5px] font-medium ${
              !yearly ? "bg-ink-900 text-white" : "text-ink-500"
            }`}
            >
            Monthly
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setYearly(true)}
            className={`h-auto hover:bg-transparent rounded-md px-2.5 py-1 text-[9.5px] font-medium ${
              yearly ? "bg-ink-900 text-white" : "text-ink-500"
            }`}
            >
            Yearly −20%
          </Button>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        {plans.map((p) => (
          <div
            key={p.name}
            className={`relative rounded-xl border p-3.5 ${
              p.popular ? "border-ink-900 bg-ink-900 text-white" : "border-ink-200 bg-white"
            }`}
          >
            {p.popular && (
              <span className="absolute -top-2 left-3 rounded-full bg-accent px-2 py-0.5 text-[8px] font-medium uppercase tracking-wider text-white">
                Popular
              </span>
            )}
            <p className="text-[10.5px] font-medium">{p.name}</p>
            <div className="mt-1.5 flex items-end gap-1">
              <span className="text-[24px] font-semibold tracking-[-0.04em]">
                ${yearly ? p.yearly : p.monthly}
              </span>
              <span className={`pb-1 text-[9px] ${p.popular ? "text-white/40" : "text-ink-400"}`}>
                /mo
              </span>
            </div>
            <ul className="mt-2.5 space-y-1.5">
              {p.features.map((f) => (
                <li key={f} className="flex items-center gap-1.5 text-[9.5px]">
                  <Check className={`h-3 w-3 ${p.popular ? "text-emerald-400" : "text-emerald-600"}`} />
                  <span className={p.popular ? "text-white/65" : "text-ink-500"}>{f}</span>
                </li>
              ))}
            </ul>
            <Button
              size="sm"
              className={`mt-3 h-auto w-full rounded-lg py-1.5 text-[9.5px] font-medium ${
                p.popular ? "bg-white text-ink-900 hover:bg-white/90" : "bg-ink-900 text-white"
              }`}
              >
              Choose {p.name}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
