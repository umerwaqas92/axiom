"use client";

import { Label } from "@/components/ui/label";

import { Textarea } from "@/components/ui/textarea";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, LogoMark, Sparkle } from "@/components/icons";
import {
  CheckCircle,
  GlobeIcon,
  MailIcon,
  PhoneIcon,
  PlusIcon,
  SlackIcon,
  SparkIcon,
} from "@/components/dashboard/icons";
import { cn } from "@/components/dashboard/ui";

const steps = [
  { id: 1, label: "Agent" },
  { id: 2, label: "Knowledge" },
  { id: 3, label: "Instructions" },
  { id: 4, label: "Test" },
  { id: 5, label: "Deploy" },
];

const templates = [
  { id: "support", name: "Support", desc: "Orders, returns, billing" },
  { id: "sales", name: "Sales", desc: "Qualify and book demos" },
  { id: "guide", name: "Product guide", desc: "Product and setup questions" },
];

const defaultPrompt = `You are Axiom, a friendly support agent for Northwind.

Resolve order, return, and billing questions using the connected knowledge.
Use Procedures for returns and refunds. Never promise a refund outside the
30-day window. If you are unsure, ask one clarifying question, then escalate.`;

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [template, setTemplate] = useState("support");
  const [name, setName] = useState("Support agent");
  const [url, setUrl] = useState("");
  const [sources, setSources] = useState<{ name: string; status: "Syncing" | "Synced" }[]>([
    { name: "help.northwind.co", status: "Synced" },
  ]);
  const [prompt, setPrompt] = useState(defaultPrompt);
  const [testing, setTesting] = useState(false);
  const [tested, setTested] = useState(false);
  const [channels, setChannels] = useState<string[]>(["Chat bubble", "Email"]);
  const [published, setPublished] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const n = params.get("name");
    if (n) setName(n);
  }, []);

  function addSource() {
    const value = url.trim();
    if (!value) return;
    setSources((s) => [...s, { name: value.replace(/^https?:\/\//, ""), status: "Syncing" }]);
    setUrl("");
    window.setTimeout(() => {
      setSources((s) => s.map((x) => ({ ...x, status: "Synced" })));
    }, 1400);
  }

  function runTest() {
    setTesting(true);
    window.setTimeout(() => {
      setTesting(false);
      setTested(true);
    }, 1100);
  }

  function toggleChannel(c: string) {
    setChannels((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  }

  function next() {
    if (step < 5) setStep(step + 1);
  }

  if (published) {
    return (
      <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-paper px-5">
        <div className="pointer-events-none absolute inset-0 grid-lines opacity-50 mask-fade-b" />
        <div className="relative w-full max-w-[520px] text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle className="h-7 w-7" />
          </span>
          <h1 className="mt-5 text-[30px] font-semibold tracking-[-0.03em]">
            {name} is live.
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-500">
            Published to {channels.length} channel{channels.length === 1 ? "" : "s"} with{" "}
            {sources.length} knowledge source{sources.length === 1 ? "" : "s"}. You can
            change any of this later.
          </p>

          <div className="mt-6 rounded-2xl border border-ink-200 bg-white p-4 text-left shadow-soft">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink-900 text-[12px] font-semibold text-white">
                  {name.charAt(0)}
                </span>
                <div>
                  <p className="text-[12px] font-medium">{name}</p>
                  <p className="text-[9.5px] text-emerald-600">Live · just now</p>
                </div>
              </div>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-medium text-emerald-700">
                Active
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {channels.map((c) => (
                <span key={c} className="rounded-md border border-ink-200 px-1.5 py-0.5 text-[9px] text-ink-500">
                  {c}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Button variant="default" size="sm"
              type="button"
              onClick={() => router.push("/dashboard")}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-ink-900 text-[11.5px] font-medium text-white hover:bg-ink-800"
            >
              Go to dashboard <ArrowRight className="h-3.5 w-3.5" />
            </Button>
            <Link
              href="/dashboard/support/playground"
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-ink-200 bg-white text-[11.5px] font-medium text-ink-700 hover:border-ink-300"
            >
              Open playground
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-paper">
      {/* Header */}
      <header className="border-b border-ink-200/80 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-4">
            <Link href="/" aria-label="Axiom home">
              <LogoMark />
            </Link>
            <span className="hidden h-5 w-px bg-ink-200 sm:block" />
            <span className="hidden text-[11px] font-medium text-ink-500 sm:block">
              Setup guide
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[10px] text-ink-400">Step {step} of 5</span>
            <Link
              href="/dashboard"
              className="rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[10px] font-medium text-ink-600 hover:border-ink-300"
            >
              Skip for now
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-[1180px] gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[1fr_360px] lg:py-12">
        {/* Left */}
        <div>
          {/* Stepper */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {steps.map((s, i) => {
              const done = step > s.id;
              const active = step === s.id;
              return (
                <div key={s.id} className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => s.id < step && setStep(s.id)}
                    className={cn(
                      "h-auto rounded-full px-2 py-1 text-[10px] font-medium hover:bg-transparent",
                      active
                        ? "bg-ink-900 text-white"
                        : done
                        ? "text-emerald-700"
                        : "text-ink-400"
                    )}
                  >
                    <span
                      className={cn(
                        "grid h-4 w-4 place-items-center rounded-full text-[8px]",
                        active
                          ? "bg-white/20 text-white"
                          : done
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-ink-100 text-ink-400"
                      )}
                    >
                      {done ? <Check className="h-2.5 w-2.5" /> : s.id}
                    </span>
                    <span className="whitespace-nowrap">{s.label}</span>
                  </Button>
                  {i < steps.length - 1 && <span className="h-px w-4 bg-ink-200" />}
                </div>
              );
            })}
          </div>

          <div className="mt-6 rounded-2xl border border-ink-200 bg-white p-5 shadow-soft sm:p-6">
            {step === 1 && (
              <div>
                <p className="text-[9.5px] font-medium uppercase tracking-[0.16em] text-ink-400">
                  Step 1
                </p>
                <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.03em]">
                  Name your agent
                </h1>
                <p className="mt-1 text-[11.5px] text-ink-500">
                  One agent per job. You can add more later.
                </p>

                <div className="mt-5">
                  <Label htmlFor="agent-name" className="text-[10.5px] font-medium text-ink-700">
                    Agent name
                  </Label>
                  <Input
                    id="agent-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-[11.5px] focus:border-ink-400 focus:outline-none focus:ring-2 focus:ring-accent/15"
                   />
                </div>

                <p className="mt-5 text-[10.5px] font-medium text-ink-700">Start from</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {templates.map((t) => (
                    <Button
                      key={t.id}
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setTemplate(t.id);
                        setName(
                          t.id === "support" ? "Support agent" : t.id === "sales" ? "Sales agent" : "Product guide"
                        );
                      }}
                      className={cn(
                        "h-auto w-full flex-col items-start gap-1 rounded-xl border p-3 text-left",
                        template === t.id
                          ? "border-ink-900 bg-ink-50/60"
                          : "border-ink-200 hover:border-ink-300"
                      )}
                    >
                      <p className="text-[10.5px] font-medium">{t.name}</p>
                      <p className="mt-0.5 text-[9px] leading-relaxed text-ink-400">{t.desc}</p>
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <p className="text-[9.5px] font-medium uppercase tracking-[0.16em] text-ink-400">
                  Step 2
                </p>
                <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.03em]">
                  Connect knowledge
                </h1>
                <p className="mt-1 text-[11.5px] text-ink-500">
                  The agent answers from these sources, and says when it doesn&apos;t know.
                </p>

                <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <GlobeIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
                    <Input
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addSource()}
                      placeholder="https://yourcompany.com/help"
                      className="h-10 w-full rounded-xl border border-ink-200 bg-white pl-9 pr-3 text-[11px] placeholder:text-ink-300 focus:border-ink-400 focus:outline-none focus:ring-2 focus:ring-accent/15"
                     />
                  </div>
                  <Button variant="default" size="sm"
                    type="button"
                    onClick={addSource}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-ink-900 px-3 text-[10.5px] font-medium text-white"
                  >
                    <PlusIcon className="h-3.5 w-3.5" /> Add
                  </Button>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {["PDF or DOCX", "Notion", "Plain text", "Q&A pairs", "Past tickets"].map((s) => (
                    <span key={s} className="rounded-full border border-ink-200 bg-white px-2.5 py-1 text-[9.5px] text-ink-500">
                      {s}
                    </span>
                  ))}
                </div>

                <div className="mt-5 space-y-1.5">
                  {sources.map((s) => (
                    <div
                      key={s.name}
                      className="flex items-center justify-between rounded-xl border border-ink-200/80 bg-[#FCFCFA] px-3 py-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <span className="grid h-6 w-6 place-items-center rounded-md bg-ink-100 text-[9px] font-semibold text-ink-500">
                          W
                        </span>
                        <span className="text-[10.5px] font-medium text-ink-700">{s.name}</span>
                      </div>
                      <span
                        className={cn(
                          "flex items-center gap-1 text-[9px]",
                          s.status === "Synced" ? "text-emerald-600" : "text-amber-600"
                        )}
                      >
                        <span
                          className={cn(
                            "h-1 w-1 rounded-full",
                            s.status === "Synced" ? "bg-emerald-500" : "animate-pulse bg-amber-500"
                          )}
                        />
                        {s.status}
                      </span>
                    </div>
                  ))}
                  {sources.length === 0 && (
                    <p className="rounded-xl border border-dashed border-ink-300 p-4 text-center text-[10px] text-ink-400">
                      No sources yet. Add a URL to continue.
                    </p>
                  )}
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <p className="text-[9.5px] font-medium uppercase tracking-[0.16em] text-ink-400">
                  Step 3
                </p>
                <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.03em]">
                  Set the behavior
                </h1>
                <p className="mt-1 text-[11.5px] text-ink-500">
                  Role, tone, and the boundaries it should never cross.
                </p>

                <div className="mt-5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="prompt" className="text-[10.5px] font-medium text-ink-700">
                      Instructions
                    </Label>
                    <span className="text-[9px] text-ink-400">Markdown supported</span>
                  </div>
                  <Textarea
                    id="prompt"
                    rows={11}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    className="mt-1.5 w-full resize-none rounded-xl border border-ink-200 bg-[#FCFCFA] p-3 font-mono text-[10px] leading-relaxed text-ink-700 focus:border-ink-400 focus:outline-none focus:ring-2 focus:ring-accent/10" />
                </div>

                <div className="mt-3 rounded-xl border border-ink-200/80 bg-white p-3">
                  <p className="flex items-center gap-1.5 text-[10px] font-medium text-ink-700">
                    <SparkIcon className="h-3 w-3 text-accent" /> Guardrails applied
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {["No prompt disclosure", "Refund window only", "Escalate if unsure"].map((g) => (
                      <span key={g} className="rounded-md bg-ink-100 px-1.5 py-0.5 text-[9px] text-ink-600">
                        {g}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div>
                <p className="text-[9.5px] font-medium uppercase tracking-[0.16em] text-ink-400">
                  Step 4
                </p>
                <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.03em]">
                  Try a real question
                </h1>
                <p className="mt-1 text-[11.5px] text-ink-500">
                  A simulated customer talks to the agent. Nothing reaches your customers.
                </p>

                <div className="mt-4 rounded-xl border border-ink-200 bg-[#FCFCFA] p-3">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-ink-100 text-[9px] font-semibold text-ink-600">
                      MC
                    </span>
                    <div>
                      <p className="text-[10px] font-medium">Maya Chen</p>
                      <p className="text-[9px] text-ink-400">simulated customer</p>
                    </div>
                  </div>
                  <div className="mt-3 space-y-2">
                    <div className="max-w-[88%] rounded-xl rounded-tl-sm bg-white px-2.5 py-2 text-[10.5px] text-ink-700 shadow-sm">
                      My headphones arrived damaged. Can I return them?
                    </div>

                    {testing && (
                      <div className="ml-auto flex w-fit items-center gap-1.5 rounded-xl rounded-tr-sm bg-ink-900 px-2.5 py-2 text-[9.5px] text-white/70">
                        <span className="h-2.5 w-2.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Thinking…
                      </div>
                    )}

                    {tested && !testing && (
                      <>
                        <div className="ml-auto max-w-[90%] rounded-xl rounded-tr-sm bg-ink-900 px-2.5 py-2 text-[10.5px] leading-relaxed text-white">
                          I found order #10482. It was delivered yesterday and is within the
                          30-day window. I can issue a refund or send a replacement.
                        </div>
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-2.5">
                          <p className="flex items-center gap-1 text-[9.5px] font-medium text-emerald-800">
                            <Check className="h-2.5 w-2.5" /> Passed · correct action · 2 turns
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <Button variant="outline" size="sm"
                  type="button"
                  onClick={runTest}
                  disabled={testing}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-[10.5px] font-medium text-ink-700 disabled:opacity-60 h-auto"
                >
                  {tested ? "Run again" : "Run test"}
                </Button>
              </div>
            )}

            {step === 5 && (
              <div>
                <p className="text-[9.5px] font-medium uppercase tracking-[0.16em] text-ink-400">
                  Step 5
                </p>
                <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.03em]">
                  Choose where it goes live
                </h1>
                <p className="mt-1 text-[11.5px] text-ink-500">
                  You can turn on more channels later. Start with one.
                </p>

                <div className="mt-5 grid gap-2 sm:grid-cols-2">
                  {[
                    { name: "Chat bubble", desc: "Floating widget on your site", icon: GlobeIcon },
                    { name: "Email", desc: "Reply from your own domain", icon: MailIcon },
                    { name: "WhatsApp", desc: "Inbound messages", icon: PhoneIcon },
                    { name: "Slack", desc: "Internal team knowledge", icon: SlackIcon },
                  ].map((c) => {
                    const on = channels.includes(c.name);
                    const Icon = c.icon;
                    return (
                      <Button
                        key={c.name}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => toggleChannel(c.name)}
                        className={cn(
                          "h-auto w-full items-center gap-2.5 rounded-xl border p-3 text-left",
                          on ? "border-ink-900 bg-ink-50/60" : "border-ink-200 hover:border-ink-300"
                        )}
                      >
                        <span
                          className={cn(
                            "grid h-7 w-7 place-items-center rounded-lg",
                            on ? "bg-ink-900 text-white" : "bg-ink-100 text-ink-500"
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[10.5px] font-medium">{c.name}</span>
                          <span className="block text-[9px] text-ink-400">{c.desc}</span>
                        </span>
                        <span
                          className={cn(
                            "grid h-4 w-4 place-items-center rounded-full border",
                            on ? "border-ink-900 bg-ink-900 text-white" : "border-ink-300"
                          )}
                        >
                          {on && <Check className="h-2.5 w-2.5" />}
                        </span>
                      </Button>
                    );
                  })}
                </div>

                <div className="mt-4 rounded-xl border border-ink-200/80 bg-[#FCFCFA] p-3">
                  <p className="text-[9.5px] font-medium uppercase tracking-[0.12em] text-ink-400">
                    Summary
                  </p>
                  <div className="mt-1.5 space-y-1 text-[10px]">
                    <div className="flex justify-between">
                      <span className="text-ink-400">Agent</span>
                      <span className="font-medium text-ink-700">{name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink-400">Knowledge</span>
                      <span className="font-medium text-ink-700">{sources.length} sources</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink-400">Channels</span>
                      <span className="font-medium text-ink-700">{channels.join(", ") || "None"}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer nav */}
          <div className="mt-4 flex items-center justify-between">
            <Button variant="outline" size="sm"
              type="button"
              onClick={() => (step === 1 ? router.push("/dashboard") : setStep(step - 1))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[10.5px] font-medium text-ink-600 hover:border-ink-300 h-auto"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> {step === 1 ? "Exit" : "Back"}
            </Button>

            {step < 5 ? (
              <Button variant="default" size="sm"
                type="button"
                onClick={next}
                disabled={step === 2 && sources.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-ink-900 px-4 py-2 text-[11px] font-medium text-white hover:bg-ink-800 disabled:cursor-not-allowed disabled:opacity-50 h-auto"
              >
                Continue <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button variant="default" size="sm"
                type="button"
                onClick={() => setPublished(true)}
                disabled={channels.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-ink-900 px-4 py-2 text-[11px] font-medium text-white hover:bg-ink-800 disabled:cursor-not-allowed disabled:opacity-50 h-auto"
              >
                Publish agent <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* Right preview */}
        <aside className="hidden lg:block">
          <div className="sticky top-8 space-y-3">
            <div className="rounded-2xl border border-ink-200 bg-white p-4 shadow-soft">
              <p className="text-[9px] font-medium uppercase tracking-[0.14em] text-ink-400">
                Live preview
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink-900 text-[11px] font-semibold text-white">
                  {name.charAt(0) || "A"}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-medium">{name || "New agent"}</p>
                  <p className="flex items-center gap-1 text-[9px] text-emerald-600">
                    <span className="h-1 w-1 rounded-full bg-emerald-500" />
                    {step === 5 ? "Ready to publish" : "Draft"}
                  </p>
                </div>
              </div>

              <div className="mt-3 space-y-2 rounded-xl bg-[#FCFCFA] p-2.5">
                <div className="max-w-[90%] rounded-lg rounded-tl-sm bg-white px-2 py-1.5 text-[9.5px] text-ink-600 shadow-sm">
                  Can I return an item after 40 days?
                </div>
                <div className="ml-auto max-w-[90%] rounded-lg rounded-tr-sm bg-ink-900 px-2 py-1.5 text-[9.5px] text-white">
                  Returns are open for 30 days. I can connect you with the team to review
                  an exception.
                </div>
              </div>

              <div className="mt-3 space-y-1.5">
                {[
                  ["Sources", `${sources.length}`],
                  ["Channels", `${channels.length}`],
                  ["Tests", tested ? "1 passed" : "Not run"],
                ].map(([l, v]) => (
                  <div key={l} className="flex justify-between text-[9.5px]">
                    <span className="text-ink-400">{l}</span>
                    <span className="font-medium text-ink-700">{v}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-ink-200/80 bg-white p-4">
              <p className="flex items-center gap-1.5 text-[10px] font-medium">
                <Sparkle className="h-3 w-3 text-accent" /> Why this order
              </p>
              <p className="mt-1 text-[9.5px] leading-relaxed text-ink-500">
                Knowledge first, then behavior, then a test. Publishing is the last step,
                so nothing reaches customers unfinished.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
