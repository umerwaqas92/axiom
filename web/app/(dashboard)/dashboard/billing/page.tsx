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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DownloadIcon, PlusIcon } from "@/components/dashboard/icons";
import { Badge, Card, Meter, PageHeader } from "@/components/dashboard/ui";
import { BillingPlans } from "@/components/dashboard/billing-plans";

const invoices = [
  { id: "INV-2094", date: "Nov 1, 2026", amount: "$0.00", status: "Free" },
  { id: "INV-2093", date: "Oct 1, 2026", amount: "$0.00", status: "Free" },
  { id: "INV-2092", date: "Sep 1, 2026", amount: "$0.00", status: "Free" },
];

export default function BillingPage() {
  return (
    <div className="mx-auto max-w-[1000px] space-y-4">
      <PageHeader
        title="Billing"
        description="Plan, payment method, tax details, and invoices."
        actions={
          <Button variant="default" size="sm" className="inline-flex items-center gap-1.5 rounded-lg bg-ink-900 px-3 py-1.5 text-[11px] font-medium text-white h-auto">
            Upgrade plan
          </Button>
        }
      />

      <Card className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-[12px] font-semibold">Free plan</p>
            <Badge tone="neutral">Current</Badge>
          </div>
          <p className="mt-1 text-[10.5px] text-ink-500">
            50 message credits per month · 1 agent · 2 seats
          </p>
          <div className="mt-2 flex items-center gap-2">
            <Meter value={0} className="w-40" />
            <span className="text-[9.5px] text-ink-400">0 / 50 credits</span>
          </div>
        </div>
        <div className="text-[10px] text-ink-400 sm:text-right">
          <p>Next reset</p>
          <p className="font-medium text-ink-700">December 1, 2026</p>
        </div>
      </Card>

      <Card className="p-4">
        <BillingPlans />
        <p className="mt-3 text-[9.5px] text-ink-400">
          Prices in USD. Yearly plans are billed annually. Cancel anytime; access continues
          until the end of the period.
        </p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-[11.5px] font-medium">Payment method</p>
            <Button variant="ghost" size="sm" className="inline-flex items-center gap-1 text-[10px] font-medium text-ink-600 hover:text-ink-900 h-auto">
              <PlusIcon className="h-3 w-3" /> Add card
            </Button>
          </div>
          <div className="mt-3 flex items-center gap-3 rounded-xl border border-ink-200 bg-[#FCFCFA] p-3">
            <span className="grid h-8 w-11 place-items-center rounded-md bg-ink-900 text-[8px] font-semibold tracking-wide text-white">
              VISA
            </span>
            <div className="flex-1">
              <p className="text-[10.5px] font-medium">•••• 4242</p>
              <p className="text-[9px] text-ink-400">Expires 04/28 · default</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[8.5px] font-medium text-emerald-700">
              Active
            </span>
          </div>
          <p className="mt-2 text-[9px] text-ink-400">
            Cards are stored by our payment processor. We never see the full number.
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-[11.5px] font-medium">Billing details</p>
          <div className="mt-3 space-y-2.5">
            <div>
              <Label htmlFor="billing-email" className="text-[9px] uppercase tracking-[0.12em] text-ink-400">
                Billing email
              </Label>
              <Input
                id="billing-email"
                defaultValue="um.waqas.khan@gmail.com"
                className="mt-1 h-9 w-full rounded-lg border border-ink-200 px-2.5 text-[10.5px] focus:border-ink-400 focus:outline-none"
               />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="tax-type" className="text-[9px] uppercase tracking-[0.12em] text-ink-400">
                  Tax type
                </Label>
                <Select defaultValue="None">
                  <SelectTrigger
                    id="tax-type"
                    aria-label="Tax type"
                    className="mt-1 h-9 w-full rounded-lg border border-ink-200 px-2.5 text-[10.5px]"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="None">None</SelectItem>
                    <SelectItem value="VAT">VAT</SelectItem>
                    <SelectItem value="GST">GST</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="tax-id" className="text-[9px] uppercase tracking-[0.12em] text-ink-400">
                  Tax ID
                </Label>
                <Input
                  id="tax-id"
                  placeholder="N/A"
                  className="mt-1 h-9 w-full rounded-lg border border-ink-200 px-2.5 text-[10.5px] focus:border-ink-400 focus:outline-none"
                 />
              </div>
            </div>
            <div className="flex justify-end">
              <Button variant="default" size="sm" className="rounded-lg bg-ink-900 px-3 py-1.5 text-[10px] font-medium text-white h-auto">
                Save
              </Button>
            </div>
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-ink-200/80 px-4 py-2.5">
          <p className="text-[11.5px] font-medium">Invoices</p>
          <Button variant="ghost" size="sm" className="inline-flex items-center gap-1 text-[10px] text-ink-500 hover:text-ink-800 h-auto">
            <DownloadIcon className="h-3 w-3" /> Export all
          </Button>
        </div>
        <Table className="w-full text-left">
          <TableHeader>
            <TableRow className="border-b border-ink-200/70 text-[9px] uppercase tracking-[0.1em] text-ink-400">
              <TableHead className="px-4 py-2 font-medium">Invoice</TableHead>
              <TableHead className="px-3 py-2 font-medium">Date</TableHead>
              <TableHead className="px-3 py-2 font-medium">Amount</TableHead>
              <TableHead className="px-3 py-2 font-medium">Status</TableHead>
              <TableHead className="px-3 py-2" />
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-ink-200/60">
            {invoices.map((i) => (
              <TableRow key={i.id} className="hover:bg-ink-50/50">
                <TableCell className="px-4 py-2.5 font-mono text-[9.5px] text-ink-700">{i.id}</TableCell>
                <TableCell className="px-3 py-2.5 text-[10px] text-ink-500">{i.date}</TableCell>
                <TableCell className="px-3 py-2.5 text-[10px] text-ink-500">{i.amount}</TableCell>
                <TableCell className="px-3 py-2.5">
                  <Badge tone="neutral">{i.status}</Badge>
                </TableCell>
                <TableCell className="px-3 py-2.5 text-right">
                  <Button variant="ghost" size="sm" className="text-[9.5px] text-ink-400 hover:text-ink-700 h-auto">Download</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <div>
        <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-ink-400">
          Add-ons
        </p>
        <div className="grid gap-2 sm:grid-cols-3">
          {[
            ["Extra agent", "$25 / agent / month", "Run one more agent in this workspace."],
            ["Remove branding", "$99 / month", "Hide Powered by Axiom on every channel."],
            ["Extra storage", "$25 / 10 MB / month", "More knowledge for large help centers."],
          ].map(([name, price, desc]) => (
            <Card key={name} className="p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[10.5px] font-medium">{name}</p>
                <span className="text-[9px] text-ink-400">{price}</span>
              </div>
              <p className="mt-1 text-[9.5px] leading-relaxed text-ink-500">{desc}</p>
              <Button variant="ghost" size="sm" className="mt-2 text-[9.5px] font-medium text-ink-700 hover:underline h-auto">
                Add →
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
