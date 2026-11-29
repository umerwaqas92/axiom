import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Check, Sparkle } from "@/components/icons";
import { FilterIcon, SearchIcon, TicketIcon } from "@/components/dashboard/icons";
import { Avatar, Badge, Card, Stat, cn } from "@/components/dashboard/ui";
import { tickets } from "@/lib/mock";

const statusTone = {
  New: "accent",
  Open: "success",
  "On hold": "warning",
  Solved: "neutral",
} as const;

const priorityTone = {
  Urgent: "danger",
  High: "warning",
  Normal: "neutral",
  Low: "neutral",
} as const;

export default function HelpdeskPage() {
  const active = tickets[0];

  return (
    <div className="mx-auto max-w-[1300px] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.03em]">Helpdesk</h1>
          <p className="text-[10.5px] text-ink-400">14 open · 3 unassigned · 2 urgent</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5">
            <SearchIcon className="h-3.5 w-3.5 text-ink-400" />
            <Input placeholder="Search tickets" className="w-[140px] bg-transparent text-[10.5px] placeholder:text-ink-400 focus:outline-none h-auto border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"  />
          </div>
          <Button variant="outline" size="sm" className="rounded-lg border border-ink-200 bg-white p-1.5 text-ink-500 h-auto" aria-label="Filters">
            <FilterIcon className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Open tickets" value="14" hint="3 unassigned" />
        <Stat label="First reply" value="4m" trend="-1m" tone="success" hint="median this week" />
        <Stat label="Resolution" value="86%" trend="+2%" tone="success" hint="last 7 days" />
        <Stat label="CSAT" value="4.7/5" hint="from 96 responses" />
      </div>

      <div className="grid gap-3 lg:grid-cols-[290px_1fr_260px]">
        {/* Ticket list */}
        <Card className="overflow-hidden">
          <div className="flex items-center gap-1 border-b border-ink-200/80 px-2 py-1.5">
            {["My inbox", "Unassigned", "All"].map((v, i) => (
              <Button
                key={v}
                variant={i === 0 ? "secondary" : "ghost"}
                size="sm"
                className={cn(
                  "h-auto rounded-md px-2 py-1 text-[9.5px] font-medium",
                  i === 0 ? "bg-ink-100 text-ink-800" : "text-ink-400 hover:text-ink-700"
                )}
              >
                {v}
              </Button>
            ))}
          </div>
          <div className="max-h-[560px] overflow-y-auto">
            {tickets.map((t, i) => (
              <div
                key={t.id}
                className={cn(
                  "cursor-pointer border-b border-ink-200/60 px-3 py-2.5 transition hover:bg-ink-50/60",
                  i === 0 && "bg-accent-soft/30"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[8.5px] text-ink-400">#{t.id}</span>
                  <span className="text-[8.5px] text-ink-400">{t.updated}</span>
                </div>
                <p className="mt-0.5 truncate text-[10.5px] font-medium">{t.subject}</p>
                <p className="text-[9px] text-ink-400">{t.requester}</p>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <Badge tone={statusTone[t.status as keyof typeof statusTone]}>{t.status}</Badge>
                  <Badge tone={priorityTone[t.priority as keyof typeof priorityTone]}>{t.priority}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Ticket detail */}
        <Card className="flex min-h-[560px] flex-col overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-ink-200/80 px-4 py-2.5">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[9px] text-ink-400">#{active.id}</span>
                <Badge tone={statusTone[active.status as keyof typeof statusTone]}>{active.status}</Badge>
                <Badge tone={priorityTone[active.priority as keyof typeof priorityTone]}>{active.priority}</Badge>
              </div>
              <p className="mt-0.5 text-[12px] font-medium">{active.subject}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <Button variant="outline" size="sm" className="rounded-lg border border-ink-200 px-2 py-1 text-[9.5px] text-ink-500 h-auto">
                Assign
              </Button>
              <Button variant="default" size="sm" className="rounded-lg bg-ink-900 px-2 py-1 text-[9.5px] font-medium text-white h-auto">
                Solve
              </Button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-[#FCFCFA] p-4">
            <div className="rounded-xl border border-accent/20 bg-accent-soft/40 p-3">
              <p className="flex items-center gap-1.5 text-[9.5px] font-medium text-accent-dark">
                <Sparkle className="h-3 w-3" /> AI summary
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-ink-600">
                Customer reports two charges for the annual plan (INV-2091 and INV-2092).
                Verified duplicate via Stripe. Refund requires billing approval.
              </p>
            </div>

            <div className="flex items-start gap-2">
              <Avatar name={active.requester} />
              <div className="max-w-[80%] rounded-2xl rounded-tl-sm border border-ink-200/70 bg-white px-3 py-2">
                <p className="text-[9px] font-medium text-ink-700">{active.requester}</p>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-600">
                  We were charged twice for the annual plan. Can you check INV-2091 and
                  INV-2092?
                </p>
              </div>
            </div>

            <div className="flex items-start justify-end gap-2">
              <div className="max-w-[80%] rounded-2xl rounded-tr-sm bg-ink-900 px-3 py-2 text-white">
                <p className="text-[9px] font-medium text-white/60">Axiom support · AI</p>
                <p className="mt-0.5 text-[10.5px] leading-relaxed">
                  I can see both invoices and the duplicate charge. I&apos;ve opened this
                  ticket with the billing team and attached both invoices.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-ink-200/70 bg-white p-2.5">
              <p className="text-[8.5px] uppercase tracking-[0.12em] text-ink-400">Action trace</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {["stripe.get_invoices", "stripe.find_payment", "escalate"].map((a) => (
                  <span key={a} className="rounded border border-ink-200 bg-[#FCFCFA] px-1.5 py-0.5 font-mono text-[8px] text-ink-500">
                    {a}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2">
              <Check className="h-3 w-3 text-emerald-600" />
              <span className="text-[9.5px] text-emerald-800">
                Verified duplicate · refund ready for approval
              </span>
            </div>
          </div>

          <div className="border-t border-ink-200/80 p-3">
            <div className="rounded-xl border border-ink-200 bg-white p-2">
              <Textarea
                rows={2}
                placeholder="Reply to the customer…"
                className="w-full resize-none bg-transparent px-1 text-[10.5px] placeholder:text-ink-400 focus:outline-none" />
              <div className="flex items-center justify-between">
                <div className="flex gap-1">
                  <Button variant="outline" size="sm" className="rounded border border-ink-200 px-1.5 py-0.5 text-[8.5px] text-ink-500 h-auto">Macro</Button>
                  <Button variant="outline" size="sm" className="rounded border border-ink-200 px-1.5 py-0.5 text-[8.5px] text-ink-500 h-auto">AI draft</Button>
                </div>
                <Button variant="default" size="sm" className="rounded-lg bg-ink-900 px-2.5 py-1 text-[9.5px] font-medium text-white h-auto">
                  Send
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {/* Customer */}
        <div className="space-y-3">
          <Card className="p-3.5">
            <p className="text-[9px] uppercase tracking-[0.12em] text-ink-400">Requester</p>
            <div className="mt-2 flex items-center gap-2">
              <Avatar name={active.requester} className="h-8 w-8 text-[10px]" />
              <div>
                <p className="text-[11px] font-medium">{active.requester}</p>
                <p className="text-[9px] text-ink-400">daniel@lumen.io</p>
              </div>
            </div>
            <div className="mt-3 space-y-1.5 text-[9.5px]">
              {[
                ["Plan", "Enterprise"],
                ["Since", "Mar 2024"],
                ["Conversations", "8"],
                ["CSAT", "4.9 / 5"],
              ].map(([l, v]) => (
                <div key={l} className="flex justify-between">
                  <span className="text-ink-400">{l}</span>
                  <span className="font-medium text-ink-700">{v}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-3.5">
            <p className="text-[9px] uppercase tracking-[0.12em] text-ink-400">Ticket fields</p>
            <div className="mt-2 space-y-2 text-[9.5px]">
              <div className="flex items-center justify-between">
                <span className="text-ink-400">Assignee</span>
                <span className="text-ink-600">{active.assignee}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-400">Team</span>
                <span className="text-ink-600">Billing</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-400">Channel</span>
                <span className="text-ink-600">Email</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-400">Tags</span>
                <span className="rounded bg-ink-100 px-1.5 py-0.5 text-[8.5px] text-ink-600">duplicate-charge</span>
              </div>
            </div>
          </Card>

          <Card className="p-3.5">
            <div className="flex items-center gap-1.5">
              <TicketIcon className="h-3.5 w-3.5 text-ink-400" />
              <p className="text-[10px] font-medium">Shopify</p>
            </div>
            <p className="mt-1 text-[9px] text-ink-400">No orders on this account.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
