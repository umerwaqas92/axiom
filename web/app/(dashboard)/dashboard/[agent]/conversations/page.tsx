import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, Sparkle } from "@/components/icons";
import { FilterIcon, SearchIcon } from "@/components/dashboard/icons";
import { Avatar, Badge, Card, cn } from "@/components/dashboard/ui";
import { conversations } from "@/lib/mock";

const statusTone = {
  Resolved: "success",
  Escalated: "warning",
  Open: "accent",
} as const;

export default function ConversationsPage() {
  const active = conversations[0];

  return (
    <div className="mx-auto max-w-[1250px]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.03em]">Conversations</h1>
          <p className="text-[10.5px] text-ink-400">1,247 conversations · last 30 days</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5">
            <SearchIcon className="h-3.5 w-3.5 text-ink-400" />
            <Input placeholder="Search conversations" className="w-[150px] bg-transparent text-[10.5px] placeholder:text-ink-400 focus:outline-none h-auto border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"  />
          </div>
          <Button variant="outline" size="sm" className="rounded-lg border border-ink-200 bg-white p-1.5 text-ink-500 h-auto" aria-label="Filters">
            <FilterIcon className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[320px_1fr]">
        {/* List */}
        <Card className="overflow-hidden">
          <div className="flex items-center gap-1 border-b border-ink-200/80 px-2 py-1.5">
            {["All", "Resolved", "Escalated"].map((f, i) => (
              <Button
                key={f}
                variant={i === 0 ? "secondary" : "ghost"}
                size="sm"
                className={cn(
                  "h-auto rounded-md px-2 py-1 text-[9.5px] font-medium",
                  i === 0 ? "bg-ink-100 text-ink-800" : "text-ink-400 hover:text-ink-700"
                )}
              >
                {f}
              </Button>
            ))}
            <span className="ml-auto text-[9px] text-ink-400">Today</span>
          </div>
          <div className="max-h-[620px] overflow-y-auto">
            {conversations.map((c, i) => (
              <div
                key={c.id}
                className={cn(
                  "cursor-pointer border-b border-ink-200/60 px-3 py-3 transition hover:bg-ink-50/60",
                  i === 0 && "bg-accent-soft/30"
                )}
              >
                <div className="flex items-start gap-2.5">
                  <Avatar name={c.name} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[10.5px] font-medium">{c.name}</p>
                      <span className="shrink-0 text-[8.5px] text-ink-400">{c.time}</span>
                    </div>
                    <p className="mt-0.5 truncate text-[9.5px] text-ink-500">{c.preview}</p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <Badge tone={statusTone[c.status as keyof typeof statusTone]}>{c.status}</Badge>
                      <span className="text-[8.5px] text-ink-400">{c.channel}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Transcript */}
        <Card className="flex flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-200/80 px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <Avatar name={active.name} />
              <div>
                <p className="text-[11.5px] font-medium">{active.name}</p>
                <p className="text-[9px] text-ink-400">{active.email} · {active.channel}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Badge tone="success">{active.resolution}</Badge>
              <Badge tone="neutral">{active.sentiment}</Badge>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-[#FCFCFA] p-4">
            {active.messages.map((m, i) => (
              <div key={i} className={cn("flex", m.role === "user" ? "justify-start" : "justify-end")}>
                <div
                  className={cn(
                    "max-w-[78%] rounded-2xl px-3 py-2 text-[11px] leading-relaxed",
                    m.role === "user"
                      ? "rounded-tl-sm border border-ink-200/70 bg-white text-ink-700"
                      : "rounded-tr-sm bg-ink-900 text-white"
                  )}
                >
                  {m.text}
                </div>
              </div>
            ))}

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
              <p className="flex items-center gap-1.5 text-[10px] font-medium text-emerald-800">
                <Check className="h-3 w-3" /> Resolved by AI in 41 seconds
              </p>
              <p className="mt-0.5 text-[9.5px] text-emerald-900/60">
                No human escalation · refund processed
              </p>
            </div>

            <div className="rounded-xl border border-ink-200/70 bg-white p-3">
              <p className="text-[9px] font-medium uppercase tracking-[0.12em] text-ink-400">
                Action trace
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {active.actions.map((a) => (
                  <span key={a} className="rounded-md border border-ink-200 bg-[#FCFCFA] px-1.5 py-1 font-mono text-[8.5px] text-ink-600">
                    {a}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-ink-200/80 p-3">
            <div className="flex items-center gap-2 rounded-xl border border-ink-200 bg-white px-3 py-2">
              <Sparkle className="h-3.5 w-3.5 text-ink-300" />
              <span className="flex-1 text-[10px] text-ink-400">Reply as a human, or take over…</span>
              <Button variant="default" size="sm" className="rounded-lg bg-ink-900 px-2.5 py-1 text-[9.5px] font-medium text-white h-auto">
                Take over
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
