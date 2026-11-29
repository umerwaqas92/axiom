"use client";

import { useState } from "react";
import { Chart, Check, Plug, Sparkle } from "./icons";

const steps = [
  {
    id: "build",
    label: "Build",
    time: "01",
    title: "Connect your knowledge",
    body: "Add your help center, files, Q&As, and past tickets. Define the role and guardrails. No code, no engineering lift.",
  },
  {
    id: "test",
    label: "Test",
    time: "02",
    title: "Run real scenarios",
    body: "A simulated customer talks to your agent. Each conversation is graded automatically, with action traces and pass rates.",
  },
  {
    id: "deploy",
    label: "Deploy",
    time: "03",
    title: "Turn on every channel",
    body: "Chat, email, voice, WhatsApp, Slack, and your helpdesk. One agent, one set of knowledge, consistent answers.",
  },
  {
    id: "optimize",
    label: "Optimize",
    time: "04",
    title: "Improve every week",
    body: "See resolution rates, topics, and escalations. Ask Backstage what changed and ship the fix before it spreads.",
  },
];

function BuildPanel() {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-ink-700">Knowledge sources</span>
        <span className="text-[10px] text-emerald-600">Synced 2m ago</span>
      </div>
      {[
        ["help.axiom.co", "84 pages", true],
        ["Returns policy.pdf", "12 KB", true],
        ["Notion · Product", "Synced", true],
        ["Zendesk tickets", "1,204 resolved", false],
      ].map(([name, meta, on]) => (
        <div
          key={name as string}
          className="flex items-center justify-between rounded-xl border border-ink-200/70 bg-white px-3 py-2.5"
        >
          <div className="flex items-center gap-2.5">
            <span
              className={`h-2 w-2 rounded-full ${on ? "bg-emerald-500" : "bg-ink-300"}`}
            />
            <div>
              <p className="text-[11px] font-medium text-ink-800">{name as string}</p>
              <p className="text-[9px] text-ink-400">{meta as string}</p>
            </div>
          </div>
          <span className="rounded-md border border-ink-200 px-1.5 py-0.5 text-[8px] text-ink-400">
            {on ? "Active" : "Paused"}
          </span>
        </div>
      ))}
    </div>
  );
}

function TestPanel() {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-ink-700">Return &amp; refund flow</span>
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-medium text-emerald-700">
          96% pass
        </span>
      </div>
      <div className="rounded-xl border border-ink-200/70 bg-white p-3">
        <div className="space-y-2">
          <div className="max-w-[80%] rounded-lg rounded-tl-sm bg-ink-50 px-2.5 py-2 text-[10px] text-ink-700">
            My headphones arrived damaged. Can I return them?
          </div>
          <div className="ml-auto max-w-[86%] rounded-lg rounded-tr-sm bg-ink-900 px-2.5 py-2 text-[10px] text-white">
            I can help. I found order #10482 — it&apos;s within the 30-day window. Want a
            replacement or a refund?
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-2.5 py-2">
            <Check className="h-3 w-3 text-emerald-600" />
            <span className="text-[9px] text-emerald-800">
              Passed · action lookup_order called · 4 turns
            </span>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[
          ["24", "runs"],
          ["23", "passed"],
          ["1", "flagged"],
        ].map(([n, l]) => (
          <div key={l} className="rounded-lg border border-ink-200/70 bg-white p-2 text-center">
            <p className="text-[14px] font-semibold">{n}</p>
            <p className="text-[8px] uppercase tracking-[0.1em] text-ink-400">{l}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function DeployPanel() {
  const channels = [
    ["Chat bubble", "Live", true],
    ["Email", "support@axiom.co", true],
    ["WhatsApp", "Connected", true],
    ["Voice", "1 number", true],
    ["Slack", "Internal", false],
    ["Zendesk", "Draft mode", false],
  ];
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-ink-700">Channels</span>
        <span className="text-[10px] text-ink-400">4 live</span>
      </div>
      {channels.map(([name, meta, on]) => (
        <div
          key={name as string}
          className="flex items-center justify-between rounded-xl border border-ink-200/70 bg-white px-3 py-2.5"
        >
          <div className="flex items-center gap-2.5">
            <span className="grid h-6 w-6 place-items-center rounded-md bg-ink-100 text-[9px] font-semibold text-ink-600">
              {(name as string).charAt(0)}
            </span>
            <div>
              <p className="text-[11px] font-medium text-ink-800">{name as string}</p>
              <p className="text-[9px] text-ink-400">{meta as string}</p>
            </div>
          </div>
          <span
            className={`flex h-4 w-7 items-center rounded-full p-0.5 ${
              on ? "bg-emerald-500" : "bg-ink-200"
            }`}
          >
            <span
              className={`h-3 w-3 rounded-full bg-white transition ${on ? "ml-auto" : ""}`}
            />
          </span>
        </div>
      ))}
    </div>
  );
}

function OptimizePanel() {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {[
          ["87.4%", "Resolution"],
          ["1,247", "Conversations"],
          ["41s", "First reply"],
          ["4.8/5", "CSAT"],
        ].map(([n, l]) => (
          <div key={l} className="rounded-xl border border-ink-200/70 bg-white p-3">
            <p className="text-[18px] font-semibold tracking-[-0.03em]">{n}</p>
            <p className="text-[8.5px] uppercase tracking-[0.12em] text-ink-400">{l}</p>
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-ink-200/70 bg-white p-3">
        <p className="flex items-center gap-1.5 text-[10px] font-medium text-ink-800">
          <Sparkle className="h-3 w-3 text-accent" /> Backstage suggestion
        </p>
        <p className="mt-1 text-[10px] leading-relaxed text-ink-500">
          18 conversations asked about the new return window. Update the policy source
          and the returns Procedure.
        </p>
        <div className="mt-2 flex gap-1.5">
          <span className="rounded-md bg-ink-900 px-2 py-1 text-[8px] font-medium text-white">
            Review change
          </span>
          <span className="rounded-md border border-ink-200 px-2 py-1 text-[8px] text-ink-500">
            Dismiss
          </span>
        </div>
      </div>
    </div>
  );
}

const panels = {
  build: BuildPanel,
  test: TestPanel,
  deploy: DeployPanel,
  optimize: OptimizePanel,
};

export function Lifecycle() {
  const [active, setActive] = useState<keyof typeof panels>("build");
  const step = steps.find((s) => s.id === active)!;
  const Panel = panels[active];

  return (
    <section id="platform" className="scroll-mt-24 py-20 sm:py-28">
      <div className="container-x">
        <div className="grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:gap-16">
          <div>
            <p className="eyebrow">The agent lifecycle</p>
            <h2 className="mt-4 text-balance text-[32px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[44px]">
              Set it up the way you&apos;d{" "}
              <span className="font-display font-normal italic text-ink-400">
                brief a teammate.
              </span>
            </h2>
            <p className="mt-4 max-w-[440px] text-[14.5px] leading-relaxed text-ink-500">
              Four steps from first source to a live agent that keeps improving. No
              sprint, no ticket, no rebuild.
            </p>

            <div className="mt-8 divide-y divide-ink-200/70 border-y border-ink-200/70">
              {steps.map((s) => {
                const isActive = s.id === active;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActive(s.id as keyof typeof panels)}
                    className={`group flex w-full items-start gap-4 py-4 text-left transition ${
                      isActive ? "" : "opacity-55 hover:opacity-100"
                    }`}
                    aria-pressed={isActive}
                  >
                    <span
                      className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border text-[10px] font-medium transition ${
                        isActive
                          ? "border-ink-900 bg-ink-900 text-white"
                          : "border-ink-300 text-ink-500"
                      }`}
                    >
                      {s.time}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between">
                        <span className="text-[14px] font-medium text-ink-900">
                          {s.label}
                        </span>
                        <span className="text-[10px] text-ink-400">{s.title}</span>
                      </span>
                      <span
                        className={`mt-1 block text-[12.5px] leading-relaxed text-ink-500 transition-all ${
                          isActive ? "max-h-20 opacity-100" : "max-h-0 overflow-hidden opacity-0"
                        }`}
                      >
                        {s.body}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-accent-soft/60 via-white to-[#F5ECFF]/60 blur-xl" />
            <div className="rounded-3xl border border-ink-200 bg-[#FCFCFA] p-3 shadow-lift sm:p-4">
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="text-[10.5px] font-medium text-ink-600">
                    Axiom workspace
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[9px] text-ink-400">
                  <Plug className="h-3 w-3" /> {step.label}
                </div>
              </div>
              <div className="min-h-[340px] rounded-2xl border border-ink-200/80 bg-[#F9F9F6] p-3 sm:p-4">
                <Panel />
              </div>
              <div className="mt-3 flex items-center justify-between px-1 text-[9.5px] text-ink-400">
                <span className="flex items-center gap-1.5">
                  <Chart className="h-3 w-3" /> All changes versioned
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="h-3 w-3 text-emerald-500" /> Ready to publish
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
