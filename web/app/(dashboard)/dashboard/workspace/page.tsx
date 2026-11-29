import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { Button } from "@/components/ui/button";
import { Badge, Card, Meter, PageHeader } from "@/components/dashboard/ui";
import { PlusIcon } from "@/components/dashboard/icons";

const members = [
  { email: "um.waqas.khan@gmail.com", since: "May 16, 2024", role: "Owner" },
  { email: "alex@northwind.co", since: "Jun 2, 2024", role: "Member" },
  { email: "sam@northwind.co", since: "Aug 14, 2024", role: "Support Associate" },
  { email: "priya@northwind.co", since: "Oct 1, 2024", role: "Viewer" },
];

const roles = [
  ["Owner", "Full access, including billing and team management.", "1 member", "bg-amber-50 text-amber-700"],
  ["Member", "Manage agents and data. Cannot edit billing or members.", "1 member", "bg-accent-soft text-accent-dark"],
  ["Support Associate", "Helpdesk only. Reply, tag, and resolve tickets.", "1 member", "bg-emerald-50 text-emerald-700"],
  ["Viewer", "Read-only access to agents and analytics.", "1 member", "bg-ink-100 text-ink-600"],
];

export default function WorkspacePage() {
  return (
    <div className="mx-auto max-w-[1000px] space-y-4">
      <PageHeader
        title="Workspace"
        description="Members, roles, usage, and billing for Axiom team."
        actions={
          <Button variant="default" size="sm" className="inline-flex items-center gap-1.5 rounded-lg bg-ink-900 px-3 py-1.5 text-[11px] font-medium text-white h-auto">
            <PlusIcon className="h-3.5 w-3.5" /> Invite members
          </Button>
        }
      />

      <div className="flex gap-1 overflow-x-auto border-b border-ink-200/80 pb-px">
        {["General", "Members", "Plans", "Billing", "API keys", "Audit logs"].map((t, i) => (
          <Button
            key={t}
            variant="ghost"
            size="sm"
            className={`h-auto shrink-0 rounded-none px-3 py-2 text-[10.5px] font-medium hover:bg-transparent ${
              i === 1 ? "border-b-2 border-ink-900 text-ink-900" : "text-ink-400 hover:text-ink-700"
            }`}
          >
            {t}
          </Button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400">Plan credits</p>
          <p className="mt-1 text-[20px] font-semibold tracking-[-0.03em]">0 / 50</p>
          <Meter value={0} className="mt-2" />
          <p className="mt-1.5 text-[9.5px] text-ink-400">Resets December 1</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400">Agents</p>
          <p className="mt-1 text-[20px] font-semibold tracking-[-0.03em]">3 / 3</p>
          <p className="mt-1.5 text-[9.5px] text-ink-400">Extra agents $25 / month</p>
          <Button variant="ghost" size="sm" className="mt-2 text-[10px] font-medium text-ink-700 hover:underline h-auto">Upgrade →</Button>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400">Seats</p>
          <p className="mt-1 text-[20px] font-semibold tracking-[-0.03em]">4</p>
          <p className="mt-1.5 text-[9.5px] text-ink-400">Unlimited on paid plans</p>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-ink-200/80 px-4 py-2.5">
          <p className="text-[11.5px] font-medium">Members</p>
          <span className="text-[9.5px] text-ink-400">4 members · 0 pending</span>
        </div>
        <div className="overflow-x-auto">
          <Table className="w-full min-w-[560px] text-left">
            <TableHeader>
              <TableRow className="border-b border-ink-200/70 text-[9px] uppercase tracking-[0.1em] text-ink-400">
                <TableHead className="px-4 py-2 font-medium">User</TableHead>
                <TableHead className="px-3 py-2 font-medium">Member since</TableHead>
                <TableHead className="px-3 py-2 font-medium">Role</TableHead>
                <TableHead className="px-3 py-2" />
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-ink-200/60">
              {members.map((m) => (
                <TableRow key={m.email} className="hover:bg-ink-50/50">
                  <TableCell className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="grid h-7 w-7 place-items-center rounded-full bg-ink-100 text-[9px] font-semibold text-ink-600">
                        {m.email.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="text-[10.5px]">{m.email}</span>
                    </div>
                  </TableCell>
                  <TableCell className="px-3 py-2.5 text-[10px] text-ink-500">{m.since}</TableCell>
                  <TableCell className="px-3 py-2.5">
                    <Badge tone={m.role === "Owner" ? "warning" : m.role === "Member" ? "accent" : m.role === "Viewer" ? "neutral" : "success"}>
                      {m.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-3 py-2.5 text-right">
                    <Button variant="ghost" size="sm" className="text-[10px] text-ink-400 hover:text-ink-700 h-auto">Manage</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <div>
        <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-ink-400">
          Roles and permissions
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {roles.map(([name, desc, count, tone]) => (
            <Card key={name} className="p-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`grid h-6 w-6 place-items-center rounded-full text-[9px] font-semibold ${tone}`}>
                    {name.charAt(0)}
                  </span>
                  <p className="text-[11px] font-medium">{name}</p>
                </div>
                <span className="text-[9px] text-ink-400">{count}</span>
              </div>
              <p className="mt-1.5 text-[9.5px] leading-relaxed text-ink-500">{desc}</p>
            </Card>
          ))}
        </div>
      </div>

      <Card className="border-red-200/70 p-4">
        <p className="text-[11.5px] font-medium text-red-700">Danger zone</p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[9.5px] text-ink-500">
            Deleting the workspace removes every agent, conversation, contact, and source.
          </p>
          <Button variant="outline" size="sm" className="rounded-lg border border-red-200 px-2.5 py-1.5 text-[10px] font-medium text-red-600 hover:bg-red-50 h-auto">
            Delete workspace
          </Button>
        </div>
      </Card>
    </div>
  );
}
