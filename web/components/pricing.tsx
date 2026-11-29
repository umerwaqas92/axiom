"use client";

import { useState } from "react";
import { ArrowRight, Check } from "./icons";

const plans = [
  {
    name: "Starter",
    blurb: "For a first agent and a small team.",
    monthly: 49,
    yearly: 39,
    features: [
      "1 AI agent",
      "700 message credits / month",
      "Website chat + email",
      "Basic analytics",
      "2 workspace seats",
    ],
    cta: "Start free trial",
    href: "/signup",
    highlight: false,
  },
  {
    name: "Growth",
    blurb: "For teams running support at scale.",
    monthly: 199,
    yearly: 159,
    features: [
      "4,000 message credits / month",
      "Actions, Procedures, Widgets",
      "Voice, WhatsApp, Slack",
      "Helpdesk inbox",
      "Unlimited seats",
      "API + MCP access",
    ],
    cta: "Start free trial",
    href: "/signup",
    highlight: true,
  },
  {
    name: "Scale",
    blurb: "For high volume and multiple brands.",
    monthly: 599,
    yearly: 479,
    features: [
      "15,000 message credits / month",
      "Advanced analytics",
      "Source suggestions",
      "Custom roles & SSO",
      "Priority support",
      "Unlimited seats",
    ],
    cta: "Talk to sales",
    href: "/demo",
    highlight: false,
  },
];

export function Pricing() {
  const [yearly, setYearly] = useState(true);

  return (
    <section id="pricing" className="scroll-mt-24 border-t border-ink-200/70 bg-cream/50 py-20 sm:py-28">
      <div className="container-x">
        <div className="mx-auto max-w-[640px] text-center">
          <p className="eyebrow justify-center">Pricing</p>
          <h2 className="mt-4 text-balance text-[32px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[44px]">
            Start small.{" "}
            <span className="font-display font-normal italic text-ink-400">
              Scale when it works.
            </span>
          </h2>
          <p className="mt-4 text-[14.5px] leading-relaxed text-ink-500">
            Every plan includes a 7-day trial. Unlimited seats from Growth up — pay for
            conversations, not per agent.
          </p>

          <div className="mt-7 inline-flex items-center gap-1 rounded-full border border-ink-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setYearly(false)}
              className={`rounded-full px-3.5 py-1.5 text-[11.5px] font-medium transition ${
                !yearly ? "bg-ink-900 text-white" : "text-ink-500 hover:text-ink-900"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setYearly(true)}
              className={`rounded-full px-3.5 py-1.5 text-[11.5px] font-medium transition ${
                yearly ? "bg-ink-900 text-white" : "text-ink-500 hover:text-ink-900"
              }`}
            >
              Yearly <span className="text-[10px] opacity-60">−20%</span>
            </button>
          </div>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative flex flex-col rounded-3xl border p-6 ${
                plan.highlight
                  ? "border-ink-900 bg-ink-900 text-white shadow-lift"
                  : "border-ink-200/80 bg-white text-ink-900 shadow-soft"
              }`}
            >
              {plan.highlight && (
                <span className="absolute -top-2.5 left-6 rounded-full bg-accent px-2.5 py-0.5 text-[9px] font-medium uppercase tracking-[0.12em] text-white">
                  Most popular
                </span>
              )}
              <div className="flex items-baseline justify-between">
                <h3 className="text-[16px] font-semibold">{plan.name}</h3>
                {plan.name === "Scale" && (
                  <span className="rounded-full border border-ink-200 px-2 py-0.5 text-[9px] text-ink-400">
                    Enterprise ready
                  </span>
                )}
              </div>
              <p
                className={`mt-1 text-[12px] leading-relaxed ${
                  plan.highlight ? "text-white/50" : "text-ink-500"
                }`}
              >
                {plan.blurb}
              </p>

              <div className="mt-6 flex items-end gap-1">
                <span className="text-[40px] font-semibold tracking-[-0.045em]">
                  ${yearly ? plan.yearly : plan.monthly}
                </span>
                <span
                  className={`pb-1.5 text-[11px] ${
                    plan.highlight ? "text-white/45" : "text-ink-400"
                  }`}
                >
                  / month
                </span>
              </div>
              <p
                className={`mt-0.5 text-[10px] ${
                  plan.highlight ? "text-white/35" : "text-ink-400"
                }`}
              >
                {yearly ? "billed yearly" : "billed monthly"}
              </p>

              <a
                href={plan.href}
                className={`mt-6 flex items-center justify-center gap-2 rounded-full px-4 py-3 text-[12.5px] font-medium transition ${
                  plan.highlight
                    ? "bg-white text-ink-900 hover:bg-white/90"
                    : "bg-ink-900 text-white hover:bg-ink-800"
                }`}
              >
                {plan.cta}
                <ArrowRight className="h-3.5 w-3.5" />
              </a>

              <ul className="mt-6 space-y-2.5 border-t pt-5"
                style={{ borderColor: plan.highlight ? "rgba(255,255,255,0.12)" : undefined }}
              >
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-[12px]">
                    <Check
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                        plan.highlight ? "text-emerald-400" : "text-emerald-600"
                      }`}
                    />
                    <span className={plan.highlight ? "text-white/65" : "text-ink-600"}>
                      {f}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="mt-6 text-center text-[11.5px] text-ink-400">
          Need custom volume, data residency, or a BAA?{" "}
          <a href="/demo" className="font-medium text-ink-700 underline-offset-4 hover:underline">
            Talk to sales
          </a>
        </p>
      </div>
    </section>
  );
}
