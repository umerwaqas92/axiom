"use client";

import { useCallback, useEffect, useState } from "react";

import { Badge, Card, Meter, PageHeader, Stat } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Billing = {
  plan: string;
  role: string;
  credits_used: number;
  credit_limit: number;
  agents: number;
  agent_limit: number;
  members: number;
  seat_limit: number;
  period_start: string;
  period_end: string;
  checkout_live: boolean;
};
type Usage = {
  from: string;
  through: string;
  agents: { agent: string; name: string; credits: number; conversations: number }[];
};

const plans = [
  {
    id: "free",
    name: "Free",
    price: 0,
    credits: 50,
    agents: 3,
    seats: 3,
    features: ["Public chat link + embed", "Sources and citations", "Suggestions and tests"],
  },
  {
    id: "pro",
    name: "Pro",
    price: 79,
    credits: 5000,
    agents: 10,
    seats: 10,
    features: ["Everything in Free", "Actions and guardrails", "Helpdesk replies", "Run-all test suites"],
  },
  {
    id: "business",
    name: "Business",
    price: 249,
    credits: 25000,
    agents: 50,
    seats: 50,
    features: ["Everything in Pro", "Priority support", "Higher agent and seat limits"],
  },
];

export default function BillingPage() {
  const { workspace } = useAuth();
  const [billing, setBilling] = useState<Billing>();
  const [usage, setUsage] = useState<Usage>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState<string>();
  const [busy, setBusy] = useState(false);

  const base = workspace ? `/v1/workspaces/${workspace.id}` : "";

  const load = useCallback(async () => {
    if (!base) return;
    setLoading(true);
    try {
      const [billingResult, usageResult] = await Promise.all([
        api<Billing>(`${base}/billing`),
        api<Usage>(`${base}/usage`).catch(() => ({ from: "", through: "", agents: [] })),
      ]);
      setBilling(billingResult);
      setUsage(usageResult);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load billing");
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
    void load();
  }, [load]);

  async function switchPlan() {
    if (!pending || !base) return;
    setBusy(true);
    setError("");
    try {
      const result = await api<Billing>(`${base}/billing`, {
        method: "PATCH",
        body: JSON.stringify({ plan: pending }),
      });
      setBilling(result);
      setNotice(`This workspace is now on the ${pending} plan.`);
      setPending(undefined);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change the plan");
    } finally {
      setBusy(false);
    }
  }

  const plan = plans.find((item) => item.id === billing?.plan) ?? plans[0];
  const canManage = billing?.role === "owner";
  const creditPct = billing ? Math.min(100, (billing.credits_used / Math.max(1, billing.credit_limit)) * 100) : 0;
  const totalCredits = usage?.agents.reduce((sum, row) => sum + row.credits, 0) ?? 0;
  const totalConversations = usage?.agents.reduce((sum, row) => sum + row.conversations, 0) ?? 0;

  return (
    <div className="mx-auto max-w-[1000px] space-y-4">
      <PageHeader
        title="Billing"
        description="Your plan, monthly limits, and credit usage. No card is charged in this environment."
        actions={<Badge tone="accent">{plan.name} plan</Badge>}
      />

      {(error || notice) && (
        <p
          role={error ? "alert" : "status"}
          className={cn(
            "rounded-lg px-3 py-2 text-[12px]",
            error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
          )}
        >
          {error || notice}
        </p>
      )}

      {loading || !billing ? (
        <Card className="p-8 text-center text-[12px] text-ink-400">Loading billing…</Card>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat
              label="Message credits"
              value={`${billing.credits_used.toLocaleString()} / ${billing.credit_limit.toLocaleString()}`}
              hint={`resets ${new Date(`${billing.period_end}T00:00:00Z`).toLocaleDateString()}`}
            />
            <Stat label="Agents" value={`${billing.agents} / ${billing.agent_limit}`} hint="used in this workspace" />
            <Stat label="Seats" value={`${billing.members} / ${billing.seat_limit}`} hint="owners, members, support, viewers" />
          </div>

          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-[13px] font-semibold">{plan.name} plan</p>
                  <Badge tone="neutral">Current</Badge>
                </div>
                <p className="mt-1 text-[11px] text-ink-500">
                  {plan.credits.toLocaleString()} credits · {plan.agents} agents · {plan.seats} seats
                </p>
              </div>
              <p className="text-[10.5px] text-ink-400">
                Current period {new Date(`${billing.period_start}T00:00:00Z`).toLocaleDateString()} –{" "}
                {new Date(`${billing.period_end}T00:00:00Z`).toLocaleDateString()}
              </p>
            </div>
            <div className="mt-4">
              <div className="flex items-center justify-between text-[10.5px] text-ink-500">
                <span>Credits used this month</span>
                <span className="font-medium text-ink-700">
                  {billing.credits_used.toLocaleString()} / {billing.credit_limit.toLocaleString()}
                </span>
              </div>
              <Meter value={creditPct} className="mt-1.5" />
              <p className="mt-1.5 text-[9.5px] text-ink-400">
                One credit is recorded for each assistant reply. Usage is tracked, not hard-blocked.
              </p>
            </div>
          </Card>

          <div>
            <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-ink-400">Plans</p>
            <div className="grid gap-3 lg:grid-cols-3">
              {plans.map((item) => {
                const current = item.id === billing.plan;
                return (
                  <Card
                    key={item.id}
                    className={cn(
                      "flex flex-col p-4",
                      item.id === "pro" && !current && "border-brand/30",
                      current && "border-ink-900/30"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[12.5px] font-semibold">{item.name}</p>
                      {current ? (
                        <Badge tone="accent">Current</Badge>
                      ) : item.id === "pro" ? (
                        <Badge tone="violet">Popular</Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-[20px] font-semibold tracking-[-0.03em]">
                      ${item.price}
                      <span className="text-[10px] font-normal text-ink-400"> / month</span>
                    </p>
                    <p className="mt-1 text-[10px] text-ink-400">
                      {item.credits.toLocaleString()} credits · {item.agents} agents · {item.seats} seats
                    </p>
                    <ul className="mt-3 flex-1 space-y-1.5">
                      {item.features.map((feature) => (
                        <li key={feature} className="text-[10.5px] leading-relaxed text-ink-500">
                          · {feature}
                        </li>
                      ))}
                    </ul>
                    <Button
                      variant={current ? "outline" : "default"}
                      size="sm"
                      disabled={current || !canManage || busy}
                      onClick={() => setPending(item.id)}
                      className={cn(
                        "mt-3 h-8 text-[11px]",
                        !current && "bg-ink-900 text-white hover:bg-ink-800"
                      )}
                    >
                      {current ? "Current plan" : canManage ? `Switch to ${item.name}` : "Owner only"}
                    </Button>
                  </Card>
                );
              })}
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-ink-400">
              Checkout isn&apos;t connected in this environment, so switching plans updates limits
              immediately and collects no payment. Owners only.
            </p>
          </div>

          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-200/80 px-4 py-2.5">
              <p className="text-[11.5px] font-medium">Usage by agent</p>
              <span className="text-[9.5px] text-ink-400">
                {usage?.from
                  ? `${new Date(`${usage.from}T00:00:00Z`).toLocaleDateString()} – ${new Date(
                      `${usage.through}T00:00:00Z`
                    ).toLocaleDateString()}`
                  : "This month"}
              </span>
            </div>
            {!usage || usage.agents.length === 0 ? (
              <p className="p-6 text-center text-[11.5px] text-ink-400">No agent usage recorded yet.</p>
            ) : (
              <Table className="w-full text-left">
                <TableHeader>
                  <TableRow className="border-b border-ink-200/70 text-[9px] uppercase tracking-[0.1em] text-ink-400">
                    <TableHead className="px-4 py-2 font-medium">Agent</TableHead>
                    <TableHead className="px-3 py-2 font-medium">Credits</TableHead>
                    <TableHead className="px-3 py-2 font-medium">Conversations</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-ink-200/60">
                  {usage.agents.map((row) => (
                    <TableRow key={row.agent || row.name}>
                      <TableCell className="px-4 py-2.5 text-[11px]">{row.name}</TableCell>
                      <TableCell className="px-3 py-2.5 text-[11px]">{row.credits}</TableCell>
                      <TableCell className="px-3 py-2.5 text-[11px]">{row.conversations}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-ink-50/60">
                    <TableCell className="px-4 py-2.5 text-[11px] font-medium">Total</TableCell>
                    <TableCell className="px-3 py-2.5 text-[11px] font-medium">{totalCredits}</TableCell>
                    <TableCell className="px-3 py-2.5 text-[11px] font-medium">{totalConversations}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            )}
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11.5px] font-medium">Invoices</p>
              <Badge>0</Badge>
            </div>
            <p className="mt-2 text-[10.5px] leading-relaxed text-ink-500">
              No invoices yet. Invoice history appears once a payment provider is connected — the
              Free plan has no charges.
            </p>
          </Card>
        </>
      )}

      <Dialog open={!!pending} onOpenChange={(open) => !open && !busy && setPending(undefined)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Switch to the {plans.find((item) => item.id === pending)?.name} plan?</DialogTitle>
            <DialogDescription>
              Limits change immediately. Checkout isn&apos;t connected, so no payment is collected in
              this environment.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border border-ink-200 bg-[#FCFCFA] p-3 text-[10.5px] leading-relaxed text-ink-600">
            {pending && (
              <>
                {(() => {
                  const target = plans.find((item) => item.id === pending);
                  if (!target) return null;
                  return `${target.credits.toLocaleString()} credits, ${target.agents} agents, ${target.seats} seats per month.`;
                })()}
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(undefined)} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={() => void switchPlan()} disabled={busy}>
              {busy ? "Switching…" : "Switch plan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
