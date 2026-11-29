import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DownloadIcon } from "@/components/dashboard/icons";
import { Badge, Card, Meter, PageHeader, Stat } from "@/components/dashboard/ui";

const days = [
  1, 0, 2, 1, 0, 3, 2, 1, 2, 0, 1, 1, 0, 2, 1, 0, 1, 2, 1, 0, 1, 1, 0, 2, 1, 0, 1, 2,
];

const perAgent = [
  { name: "Support agent", credits: 9, conversations: 412, share: 75 },
  { name: "Sales agent", credits: 3, conversations: 128, share: 25 },
  { name: "Product guide", credits: 0, conversations: 0, share: 0 },
];

export default function UsagePage() {
  const max = Math.max(...days);

  return (
    <div className="mx-auto max-w-[1000px] space-y-4">
      <PageHeader
        title="Usage"
        description="Where credits go, and what to expect next month."
        actions={
          <>
            <div className="flex rounded-lg border border-ink-200 bg-white p-0.5">
              {["This month", "Last month", "90d"].map((r, i) => (
                <Button
                  key={r}
                  variant={i === 0 ? "default" : "ghost"}
                  size="sm"
                  className={`h-auto rounded-md px-2.5 py-1 text-[9.5px] font-medium ${
                    i === 0 ? "bg-ink-900 text-white" : "text-ink-500"
                  }`}
                >
                  {r}
                </Button>
              ))}
            </div>
            <Button variant="outline" size="sm" className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[10px] font-medium text-ink-600 h-auto">
              <DownloadIcon className="h-3 w-3" /> Export
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Plan credits" value="12 / 50" hint="resets December 1" trend="24%" />
        <Stat label="Auto-recharge" value="0" hint="not enabled" />
        <Stat label="Agents" value="3 / 3" hint="one per job" />
        <Stat label="Overage" value="$0.00" hint="none this cycle" />
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11.5px] font-medium">Credits per day</p>
            <p className="text-[9.5px] text-ink-400">November 2026 · UTC</p>
          </div>
          <Badge tone="accent">24% of plan</Badge>
        </div>
        <div className="mt-4 flex h-[120px] items-end gap-1">
          {days.map((d, i) => (
            <div key={i} className="group flex flex-1 flex-col items-center justify-end gap-1">
              <div
                className={`w-full rounded-t-sm ${
                  d === 0 ? "bg-ink-100" : d === max ? "bg-ink-900" : "bg-ink-300"
                } hover:bg-ink-900`}
                style={{ height: `${Math.max(4, (d / max) * 96)}px` }}
                title={`${d} credits`}
              />
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[9px] text-ink-400">
          <span>Nov 1</span>
          <span>Nov 15</span>
          <span>Nov 29</span>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-ink-200/80 px-4 py-2.5">
            <p className="text-[11.5px] font-medium">Credits per agent</p>
            <span className="text-[9.5px] text-ink-400">12 total</span>
          </div>
          <Table className="w-full text-left">
            <TableHeader>
              <TableRow className="border-b border-ink-200/70 text-[9px] uppercase tracking-[0.1em] text-ink-400">
                <TableHead className="px-4 py-2 font-medium">Agent</TableHead>
                <TableHead className="px-3 py-2 font-medium">Credits</TableHead>
                <TableHead className="px-3 py-2 font-medium">Share</TableHead>
                <TableHead className="px-3 py-2 font-medium">Conversations</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-ink-200/60">
              {perAgent.map((a) => (
                <TableRow key={a.name} className="hover:bg-ink-50/50">
                  <TableCell className="px-4 py-3 text-[10.5px] font-medium">{a.name}</TableCell>
                  <TableCell className="px-3 py-3 text-[10.5px] text-ink-600">{a.credits}</TableCell>
                  <TableCell className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <Meter value={a.share} className="w-16" />
                      <span className="text-[9px] text-ink-400">{a.share}%</span>
                    </div>
                  </TableCell>
                  <TableCell className="px-3 py-3 text-[10px] text-ink-400">{a.conversations}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <Card className="p-4">
          <p className="text-[11.5px] font-medium">Usage alert</p>
          <p className="mt-0.5 text-[9.5px] text-ink-500">
            Email the workspace owner before credits run out.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-[10px] text-ink-400">Alert at</span>
            <Input
              defaultValue="80"
              className="h-8 w-14 rounded-lg border border-ink-200 px-2 text-[10.5px] focus:outline-none"
             />
            <span className="text-[10px] text-ink-400">% of plan</span>
          </div>
          <div className="mt-3 rounded-xl border border-ink-200 bg-[#FCFCFA] p-2.5">
            <p className="text-[9px] uppercase tracking-[0.12em] text-ink-400">Recipients</p>
            <p className="mt-1 text-[10px] text-ink-700">um.waqas.khan@gmail.com</p>
          </div>
          <Button variant="default" size="sm" className="mt-3 w-full rounded-lg bg-ink-900 py-1.5 text-[10px] font-medium text-white h-auto">
            Save alert
          </Button>
          <div className="mt-3 border-t border-ink-200/70 pt-2.5">
            <p className="text-[9px] uppercase tracking-[0.12em] text-ink-400">Next reset</p>
            <p className="mt-0.5 text-[10.5px] font-medium">December 1, 2026</p>
            <p className="text-[9px] text-ink-400">Unused plan credits do not roll over.</p>
          </div>
        </Card>
      </div>

      <Card className="flex flex-col items-start justify-between gap-3 p-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-medium">Expecting more volume?</p>
          <p className="mt-0.5 text-[9.5px] text-ink-500">
            Auto-recharge adds credits when you fall below a threshold. They don&apos;t expire.
          </p>
        </div>
        <Button variant="outline" size="sm" className="shrink-0 rounded-lg border border-ink-200 px-3 py-1.5 text-[10px] font-medium text-ink-700 h-auto">
          Enable auto-recharge
        </Button>
      </Card>
    </div>
  );
}
