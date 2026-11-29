import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SparkIcon, SlackIcon } from "@/components/dashboard/icons";
import { Badge, Card, PageHeader } from "@/components/dashboard/ui";
import { analytics } from "@/lib/mock";

const prompts = [
  "Review and improve my agent's instructions",
  "What are customers asking about most this week?",
  "Audit my agent's configuration for gaps",
  "Draft a procedure for plan upgrades",
];

export default function BackstagePage() {
  return (
    <div className="mx-auto max-w-[1100px] space-y-4">
      <PageHeader
        title="Backstage"
        description="Ask your own conversations anything. Approve the fix."
        actions={<Badge tone="accent">Beta</Badge>}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <Card className="flex min-h-[560px] flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-ink-200/80 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-ink-900 text-white">
                <SparkIcon className="h-3 w-3" />
              </span>
              <div>
                <p className="text-[11px] font-medium">Backstage</p>
                <p className="text-[9px] text-emerald-600">Auto mode · reads conversations</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" className="text-[10px] text-ink-400 hover:text-ink-700 h-auto">Clear</Button>
          </div>

          <div className="flex-1 space-y-4 bg-[#FCFCFA] p-4">
            <div className="flex gap-2.5">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink-900 text-white">
                <SparkIcon className="h-3.5 w-3.5" />
              </span>
              <div className="max-w-[90%] rounded-2xl rounded-tl-sm border border-ink-200/70 bg-white p-3">
                <p className="text-[11px] leading-relaxed text-ink-700">
                  Good afternoon, Umer. This week the agent handled{" "}
                  <strong>{analytics.conversations}</strong> conversations. Resolution is up
                  3.2%. The biggest theme is returns, followed by billing.
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {[
                    ["Resolution", analytics.resolution],
                    ["Escalation", analytics.escalation],
                    ["CSAT", analytics.csat],
                  ].map(([l, v]) => (
                    <div key={l} className="rounded-lg border border-ink-200/70 bg-[#FCFCFA] p-2">
                      <p className="text-[8px] uppercase tracking-[0.1em] text-ink-400">{l}</p>
                      <p className="text-[14px] font-semibold">{v}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[10px] leading-relaxed text-ink-500">
                  Suggested: add the new return window to the policy source. 18
                  conversations asked about it.
                </p>
                <div className="mt-2 flex gap-1.5">
                  <Button variant="default" size="sm" className="rounded-lg bg-ink-900 px-2 py-1 text-[9.5px] font-medium text-white h-auto">
                    Review change
                  </Button>
                  <Button variant="outline" size="sm" className="rounded-lg border border-ink-200 px-2 py-1 text-[9.5px] text-ink-500 h-auto">
                    Dismiss
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <div className="max-w-[80%] rounded-2xl rounded-tr-sm bg-ink-900 px-3 py-2 text-[11px] text-white">
                Which topics are driving escalations?
              </div>
            </div>

            <div className="flex gap-2.5">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink-900 text-white">
                <SparkIcon className="h-3.5 w-3.5" />
              </span>
              <div className="max-w-[90%] rounded-2xl rounded-tl-sm border border-ink-200/70 bg-white p-3">
                <p className="text-[11px] leading-relaxed text-ink-700">
                  Billing. 84 escalations mentioned duplicate charges or invoice copies.
                  The agent verified the order but not the account before calling Stripe.
                </p>
                <p className="mt-1 text-[9.5px] text-ink-400">
                  Based on 84 conversations · 12 shown
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-ink-200/80 p-3">
            <div className="flex items-center gap-2 rounded-xl border border-ink-200 bg-white px-3 py-2">
              <SparkIcon className="h-3.5 w-3.5 text-ink-300" />
              <Input
                placeholder="Ask about customers, credits, or configuration…"
                className="w-full bg-transparent text-[10.5px] placeholder:text-ink-400 focus:outline-none h-auto border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
               />
              <Button variant="default" size="sm" className="rounded-lg bg-ink-900 px-2.5 py-1 text-[9.5px] font-medium text-white h-auto">
                Ask
              </Button>
            </div>
          </div>
        </Card>

        <div className="space-y-3">
          <Card className="p-4">
            <p className="text-[11px] font-medium">Try asking</p>
            <div className="mt-2 space-y-1.5">
              {prompts.map((p) => (
                <Button variant="outline" size="sm"
                  key={p}
                  className="w-full rounded-lg border border-ink-200 px-2.5 py-2 text-left text-[10px] leading-relaxed text-ink-600 transition hover:border-ink-300 hover:bg-ink-50/60 h-auto"
                >
                  {p}
                </Button>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-2">
              <SlackIcon className="h-4 w-4 text-ink-500" />
              <p className="text-[11px] font-medium">Backstage on Slack</p>
            </div>
            <p className="mt-1 text-[10px] leading-relaxed text-ink-500">
              Ask questions and approve changes without opening the dashboard.
            </p>
            <Button variant="outline" size="sm" className="mt-2 w-full rounded-lg border border-ink-200 py-1.5 text-[10px] font-medium text-ink-600 h-auto">
              Connect Slack
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
