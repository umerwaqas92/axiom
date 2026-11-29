import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { Button } from "@/components/ui/button";
import { AnalyticsIcon, DownloadIcon } from "@/components/dashboard/icons";
import { Badge, Card, PageHeader, Stat } from "@/components/dashboard/ui";
import { analytics, conversations } from "@/lib/mock";

export default function AnalyticsPage() {
  const max = Math.max(...analytics.daily.map((d) => d.value));

  return (
    <div className="mx-auto max-w-[1150px] space-y-4">
      <PageHeader
        title="Analytics"
        description="What the agent resolved, and where it needs help."
        actions={
          <>
            <div className="flex rounded-lg border border-ink-200 bg-white p-0.5">
              {["7d", "30d", "90d"].map((r, i) => (
                <Button
                  key={r}
                  variant={i === 0 ? "default" : "ghost"}
                  size="sm"
                  className={`h-auto rounded-md px-2.5 py-1 text-[10px] font-medium ${
                    i === 0 ? "bg-ink-900 text-white" : "text-ink-500 hover:text-ink-800"
                  }`}
                >
                  {r}
                </Button>
              ))}
            </div>
            <Button variant="outline" size="sm" className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[10.5px] font-medium text-ink-600 h-auto">
              <DownloadIcon className="h-3 w-3" /> Export
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Resolution rate" value={analytics.resolution} trend="+3.2%" tone="success" hint="vs previous 7 days" />
        <Stat label="Conversations" value={analytics.conversations} trend="+8.1%" tone="success" hint="across all channels" />
        <Stat label="Escalation rate" value={analytics.escalation} trend="-1.4%" tone="success" hint="lower is better" />
        <Stat label="CSAT" value={analytics.csat} trend="+0.2" tone="success" hint="from 312 ratings" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11.5px] font-medium">Conversations</p>
              <p className="text-[9.5px] text-ink-400">Nov 22 – Nov 28</p>
            </div>
            <Badge tone="accent">
              <AnalyticsIcon className="h-3 w-3" /> 1,247 total
            </Badge>
          </div>
          <div className="mt-5 flex h-[150px] items-end gap-2">
            {analytics.daily.map((d) => (
              <div key={d.day} className="group flex flex-1 flex-col items-center gap-1.5">
                <span className="text-[8.5px] font-medium text-ink-400 opacity-0 transition group-hover:opacity-100">
                  {d.value}
                </span>
                <div
                  className="w-full rounded-t-md bg-ink-200 transition group-hover:bg-ink-900"
                  style={{ height: `${(d.value / max) * 110}px` }}
                />
                <span className="text-[8.5px] text-ink-400">{d.day}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <p className="text-[11.5px] font-medium">Sentiment</p>
          <p className="text-[9.5px] text-ink-400">Across 1,247 conversations</p>
          <div className="mt-4 flex h-2.5 overflow-hidden rounded-full">
            <div className="w-[62%] bg-emerald-500" />
            <div className="w-[24%] bg-ink-300" />
            <div className="w-[10%] bg-amber-400" />
            <div className="w-[4%] bg-red-400" />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {[
              ["Positive", "62%", "bg-emerald-500"],
              ["Neutral", "24%", "bg-ink-300"],
              ["Frustrated", "10%", "bg-amber-400"],
              ["Negative", "4%", "bg-red-400"],
            ].map(([l, v, c]) => (
              <div key={l} className="flex items-center gap-1.5 text-[10px]">
                <span className={`h-1.5 w-1.5 rounded-full ${c}`} />
                <span className="flex-1 text-ink-500">{l}</span>
                <span className="font-medium text-ink-700">{v}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-lg border border-ink-200/70 bg-[#FCFCFA] p-2.5 text-[9.5px] leading-relaxed text-ink-500">
            14 negative conversations mentioned duplicate charges. Billing is the top
            driver this week.
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[11.5px] font-medium">Topics</p>
            <Button variant="ghost" size="sm" className="text-[10px] text-ink-400 hover:text-ink-700 h-auto">Manage</Button>
          </div>
          <div className="mt-3 space-y-2.5">
            {analytics.topics.map((t) => (
              <div key={t.name}>
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="text-ink-600">{t.name}</span>
                  <span className="text-ink-400">{t.count}</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-ink-100">
                  <div className="h-full rounded-full bg-ink-900" style={{ width: `${t.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <p className="text-[11.5px] font-medium">Actions used</p>
          <div className="mt-2 overflow-x-auto">
            <Table className="w-full min-w-[340px] text-left">
              <TableHeader>
                <TableRow className="border-b border-ink-200/70 text-[9px] uppercase tracking-[0.1em] text-ink-400">
                  <TableHead className="py-1.5 font-medium">Action</TableHead>
                  <TableHead className="py-1.5 font-medium">Calls</TableHead>
                  <TableHead className="py-1.5 font-medium">Success</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-ink-200/60">
                {analytics.actions.map((a) => (
                  <TableRow key={a.name} className="text-[10.5px]">
                    <TableCell className="py-2 font-mono text-[9.5px] text-ink-700">{a.name}</TableCell>
                    <TableCell className="py-2 text-ink-500">{a.calls}</TableCell>
                    <TableCell className="py-2 text-emerald-600">{a.success}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <p className="text-[11.5px] font-medium">Recent conversations</p>
          <a href="#" className="text-[10px] text-ink-400 hover:text-ink-700">View all</a>
        </div>
        <div className="mt-2 divide-y divide-ink-200/60">
          {conversations.slice(0, 3).map((c) => (
            <div key={c.id} className="flex items-center gap-3 py-2.5">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-ink-100 text-[9px] font-semibold text-ink-600">
                {c.name.split(" ").map((p) => p[0]).join("")}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[10.5px] font-medium">{c.name}</p>
                <p className="truncate text-[9.5px] text-ink-400">{c.preview}</p>
              </div>
              <Badge tone={c.status === "Resolved" ? "success" : c.status === "Escalated" ? "warning" : "neutral"}>
                {c.status}
              </Badge>
              <span className="text-[9px] text-ink-400">{c.time}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
