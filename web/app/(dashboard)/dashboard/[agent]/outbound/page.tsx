import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { Button } from "@/components/ui/button";
import { PlusIcon } from "@/components/dashboard/icons";
import { Badge, Card, Meter, PageHeader } from "@/components/dashboard/ui";

const campaigns = [
  { name: "VIP early access", status: "Live", audience: "Pro customers", sent: 1240, delivered: "98%", read: "72%", replied: "18%" },
  { name: "Renewal reminder", status: "Scheduled", audience: "Renews in 14 days", sent: 0, delivered: "—", read: "—", replied: "—" },
  { name: "Win-back · 90 days", status: "Draft", audience: "Churned", sent: 0, delivered: "—", read: "—", replied: "—" },
];

export default function OutboundPage() {
  return (
    <div className="mx-auto max-w-[1100px] space-y-4">
      <PageHeader
        title="Outbound"
        description="Message your contacts proactively, with approved templates."
        actions={
          <Button variant="default" size="sm" className="inline-flex items-center gap-1.5 rounded-lg bg-ink-900 px-3 py-1.5 text-[11px] font-medium text-white h-auto">
            <PlusIcon className="h-3.5 w-3.5" /> New campaign
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          ["Sent", "1,240", "this month"],
          ["Delivered", "98%", "+0.4%"],
          ["Read", "72%", "+3.1%"],
          ["Replied", "18%", "+1.2%"],
        ].map(([l, v, h]) => (
          <Card key={l} className="p-4">
            <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400">{l}</p>
            <p className="mt-1 text-[20px] font-semibold tracking-[-0.03em]">{v}</p>
            <p className="text-[9.5px] text-ink-400">{h}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-ink-200/80 px-4 py-2.5">
            <p className="text-[11.5px] font-medium">Campaigns</p>
            <Badge tone="success">WhatsApp connected</Badge>
          </div>
          <div className="overflow-x-auto">
            <Table className="w-full min-w-[640px] text-left">
              <TableHeader>
                <TableRow className="border-b border-ink-200/70 text-[9px] uppercase tracking-[0.1em] text-ink-400">
                  <TableHead className="px-4 py-2 font-medium">Campaign</TableHead>
                  <TableHead className="px-3 py-2 font-medium">Status</TableHead>
                  <TableHead className="px-3 py-2 font-medium">Sent</TableHead>
                  <TableHead className="px-3 py-2 font-medium">Delivered</TableHead>
                  <TableHead className="px-3 py-2 font-medium">Read</TableHead>
                  <TableHead className="px-3 py-2 font-medium">Replied</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-ink-200/60">
                {campaigns.map((c) => (
                  <TableRow key={c.name} className="hover:bg-ink-50/50">
                    <TableCell className="px-4 py-3">
                      <p className="text-[10.5px] font-medium">{c.name}</p>
                      <p className="text-[9px] text-ink-400">{c.audience}</p>
                    </TableCell>
                    <TableCell className="px-3 py-3">
                      <Badge tone={c.status === "Live" ? "success" : c.status === "Scheduled" ? "accent" : "neutral"}>
                        {c.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-3 py-3 text-[10px] text-ink-500">{c.sent || "—"}</TableCell>
                    <TableCell className="px-3 py-3 text-[10px] text-ink-500">{c.delivered}</TableCell>
                    <TableCell className="px-3 py-3 text-[10px] text-ink-500">{c.read}</TableCell>
                    <TableCell className="px-3 py-3 text-[10px] text-emerald-600">{c.replied}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>

        <div className="space-y-3">
          <Card className="p-4">
            <p className="text-[11px] font-medium">How it works</p>
            <ol className="mt-2 space-y-2">
              {[
                "Pick an audience from your contacts.",
                "Choose an approved WhatsApp template.",
                "Send and track delivery in real time.",
              ].map((s, i) => (
                <li key={s} className="flex items-start gap-2 text-[10px] leading-relaxed text-ink-500">
                  <span className="mt-px grid h-4 w-4 shrink-0 place-items-center rounded-full bg-ink-900 text-[8px] text-white">
                    {i + 1}
                  </span>
                  {s}
                </li>
              ))}
            </ol>
          </Card>

          <Card className="p-4">
            <p className="text-[11px] font-medium">Delivery</p>
            <div className="mt-2 space-y-2">
              {[
                ["Sent", 100],
                ["Delivered", 98],
                ["Read", 72],
                ["Replied", 18],
              ].map(([l, v]) => (
                <div key={l as string}>
                  <div className="flex justify-between text-[9px] text-ink-500">
                    <span>{l}</span>
                    <span>{v}%</span>
                  </div>
                  <Meter value={Number(v)} className="mt-1 h-1" />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
