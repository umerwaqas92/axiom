import { Button } from "@/components/ui/button";
import { Check, Sparkle } from "@/components/icons";
import { ChevronDown, DotsIcon, ExternalIcon } from "@/components/dashboard/icons";
import { Toggle } from "@/components/dashboard/toggle";
import { Badge, Card } from "@/components/dashboard/ui";

export default async function PlaygroundPage({
  params,
}: {
  params: Promise<{ agent: string }>;
}) {
  const { agent } = await params;
  const initial = agent.charAt(0).toUpperCase();

  return (
    <div className="mx-auto max-w-[1180px]">
      {/* Channel bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="inline-flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[11.5px] font-medium h-auto">
            <span className="grid h-5 w-5 place-items-center rounded-md bg-ink-900 text-[9px] text-white">
              {initial}
            </span>
            Chat Bubble
            <ChevronDown className="h-3 w-3 text-ink-400" />
          </Button>
          <Button variant="outline" size="sm" className="rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[11px] text-ink-600 hover:border-ink-300 h-auto">
            Chat as user
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[11px] text-ink-600 hover:border-ink-300 h-auto">
            Preview <ExternalIcon className="h-3 w-3" />
          </Button>
          <Button variant="default" size="sm" className="inline-flex items-center gap-1.5 rounded-lg bg-ink-900 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-ink-800 h-auto">
            Deploy <ChevronDown className="h-3 w-3" />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
        {/* Config panel */}
        <Card className="overflow-hidden">
          <div className="flex border-b border-ink-200/80">
            {["Overview", "Display", "Voice", "Actions"].map((t, i) => (
              <Button
                key={t}
                variant="ghost"
                size="sm"
                className={`h-auto flex-1 rounded-none px-2 py-2.5 text-[10.5px] font-medium hover:bg-transparent ${
                  i === 0
                    ? "border-b-2 border-ink-900 text-ink-900"
                    : "text-ink-400 hover:text-ink-700"
                }`}
              >
                {t}
              </Button>
            ))}
          </div>

          <div className="space-y-3 p-3.5">
            <div className="rounded-xl border border-ink-200/80 p-3">
              <div className="flex items-center justify-between">
                <p className="text-[9.5px] font-medium uppercase tracking-[0.14em] text-ink-400">
                  Model
                </p>
                <span className="text-[9px] text-ink-400">frontier</span>
              </div>
              <div className="mt-2 flex items-center justify-between rounded-lg border border-ink-200 px-2.5 py-2">
                <span className="flex items-center gap-1.5 text-[11.5px] font-medium">
                  <Sparkle className="h-3.5 w-3.5 text-accent" /> Auto
                </span>
                <Badge tone="accent">Recommended</Badge>
              </div>
              <p className="mt-2 text-[9.5px] leading-relaxed text-ink-400">
                Picks the best model per task. Upgrade for attachments and advanced models.
              </p>
            </div>

            <div className="rounded-xl border border-ink-200/80 p-3">
              <div className="flex items-center justify-between">
                <p className="text-[9.5px] font-medium uppercase tracking-[0.14em] text-ink-400">
                  Data sources
                </p>
                <span className="flex items-center gap-1 text-[9px] text-emerald-600">
                  <span className="h-1 w-1 rounded-full bg-emerald-500" /> Synced
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[10.5px]">
                <span className="text-ink-600">24 sources</span>
                <span className="text-ink-400">1.8 MB / 40 MB</span>
              </div>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-ink-100">
                <div className="h-full w-[62%] rounded-full bg-ink-800" />
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {["Website", "Files", "Notion", "Q&A"].map((s) => (
                  <span key={s} className="rounded border border-ink-200 px-1.5 py-0.5 text-[9px] text-ink-500">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-ink-200/80 p-3">
              <div className="flex items-center justify-between">
                <p className="text-[9.5px] font-medium uppercase tracking-[0.14em] text-ink-400">
                  Instructions
                </p>
                <Button variant="ghost" size="sm" className="text-[9px] text-ink-400 hover:text-ink-700 h-auto">Edit</Button>
              </div>
              <p className="mt-2 line-clamp-4 text-[10.5px] leading-relaxed text-ink-600">
                You are Axiom, a friendly support agent for Northwind. Resolve order,
                return, and billing questions. Use Procedures for returns. Never promise
                refunds outside the 30-day window.
              </p>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-ink-200/80 p-3">
              <div>
                <p className="text-[11px] font-medium">Channel visible</p>
                <p className="text-[9.5px] text-ink-400">Disabled channels receive no messages.</p>
              </div>
              <Toggle defaultOn />
            </div>

            <div className="rounded-xl border border-ink-200/80 p-3">
              <p className="text-[9.5px] font-medium uppercase tracking-[0.14em] text-ink-400">
                Actions on this channel
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                {["Order lookup", "Returns", "Escalate"].map((a) => (
                  <span key={a} className="rounded-md bg-ink-100 px-1.5 py-1 text-[9px] text-ink-600">
                    {a}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Preview */}
        <div className="dot-grid relative flex min-h-[560px] items-center justify-center rounded-2xl border border-ink-200/80 bg-[#FBFBF9] p-4">
          <div className="w-full max-w-[380px] overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-lift">
            <div className="flex items-center justify-between border-b border-ink-200/70 px-3 py-2.5">
              <div className="flex items-center gap-2">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-ink-900 text-[9px] font-semibold text-white">
                  {initial}
                </span>
                <div>
                  <p className="text-[11px] font-medium">Axiom support</p>
                  <p className="flex items-center gap-1 text-[8.5px] text-emerald-600">
                    <span className="h-1 w-1 rounded-full bg-emerald-500" /> Online
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="sm" className="rounded-md p-1 text-ink-300 hover:text-ink-600 h-auto" aria-label="More">
                <DotsIcon className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-2.5 px-3 py-3">
              <div className="max-w-[86%] rounded-xl rounded-tl-sm bg-ink-50 px-2.5 py-2 text-[10.5px] leading-relaxed text-ink-700">
                Hi Maya — I can see order #10482. It was delivered yesterday. Want me to
                start a return?
              </div>
              <div className="ml-auto max-w-[86%] rounded-xl rounded-tr-sm bg-ink-900 px-2.5 py-2 text-[10.5px] leading-relaxed text-white">
                Yes, the headphones arrived damaged.
              </div>
              <div className="max-w-[94%] space-y-2 rounded-xl rounded-tl-sm border border-emerald-200 bg-emerald-50/60 p-2.5">
                <p className="flex items-center gap-1 text-[10px] font-medium text-emerald-800">
                  <Check className="h-3 w-3" /> Return approved
                </p>
                <p className="text-[9.5px] leading-relaxed text-emerald-900/70">
                  Label created. Refund will land in 3–5 business days.
                </p>
                <div className="flex gap-1.5">
                  <span className="rounded bg-white px-2 py-1 text-[9px] font-medium text-emerald-800">
                    Download label
                  </span>
                  <span className="rounded border border-emerald-200 px-2 py-1 text-[9px] text-emerald-800">
                    Track order
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg border border-ink-200/70 bg-white px-2 py-1.5">
                <span className="text-[9px] text-ink-400">Powered by Axiom</span>
              </div>
            </div>

            <div className="border-t border-ink-200/70 p-2.5">
              <div className="flex items-center gap-2 rounded-xl border border-ink-200 px-2.5 py-2">
                <span className="flex-1 text-[10px] text-ink-400">Message…</span>
                <span className="grid h-6 w-6 place-items-center rounded-full bg-ink-900 text-[10px] text-white">
                  ↑
                </span>
              </div>
            </div>
          </div>

          <div className="absolute bottom-4 left-4 hidden items-center gap-2 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[9.5px] text-ink-500 shadow-soft sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Live preview · synced 2m ago
          </div>
        </div>
      </div>
    </div>
  );
}
