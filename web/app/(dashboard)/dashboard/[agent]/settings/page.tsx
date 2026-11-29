import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Toggle } from "@/components/dashboard/toggle";
import { Badge, Card, Divider, PageHeader } from "@/components/dashboard/ui";

const tabs = ["General", "Email", "Helpdesk", "Custom fields", "Custom domains", "Webhooks", "Notifications"];

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ agent: string }>;
}) {
  const { agent } = await params;

  return (
    <div className="mx-auto max-w-[900px] space-y-4">
      <PageHeader title="Settings" description="Agent-level configuration and limits." />

      <div className="flex gap-1 overflow-x-auto border-b border-ink-200/80 pb-px">
        {tabs.map((t, i) => (
          <Button
            key={t}
            variant="ghost"
            size="sm"
            className={`h-auto shrink-0 rounded-none px-3 py-2 text-[10.5px] font-medium hover:bg-transparent ${
              i === 0 ? "border-b-2 border-ink-900 text-ink-900" : "text-ink-400 hover:text-ink-700"
            }`}
          >
            {t}
          </Button>
        ))}
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[12px] font-medium">Agent details</p>
            <p className="text-[10px] text-ink-400">Basic information about the agent.</p>
          </div>
          <Badge tone="success">Live</Badge>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-ink-200/70 bg-[#FCFCFA] p-3">
            <p className="text-[9px] uppercase tracking-[0.12em] text-ink-400">Agent ID</p>
            <p className="mt-1 font-mono text-[10.5px] text-ink-700">agt_{agent}_01</p>
          </div>
          <div className="rounded-xl border border-ink-200/70 bg-[#FCFCFA] p-3">
            <p className="text-[9px] uppercase tracking-[0.12em] text-ink-400">Storage</p>
            <p className="mt-1 text-[10.5px] text-ink-700">1.9 MB / 40 MB</p>
          </div>
        </div>
        <div className="mt-3">
          <Label htmlFor="agent-name" className="text-[10px] font-medium uppercase tracking-[0.12em] text-ink-400">
            Name
          </Label>
          <Input
            id="agent-name"
            defaultValue="Support agent"
            className="mt-1.5 h-9 w-full rounded-lg border border-ink-200 bg-white px-3 text-[11.5px] focus:border-ink-400 focus:outline-none"
           />
        </div>
        <div className="mt-3 flex justify-end">
          <Button variant="default" size="sm" className="rounded-lg bg-ink-900 px-3 py-1.5 text-[10.5px] font-medium text-white h-auto">Save</Button>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[12px] font-medium">Credits limit</p>
            <p className="text-[10px] text-ink-400">
              Cap what this agent can spend from the workspace allowance.
            </p>
          </div>
          <Toggle label="Limit credits" />
        </div>
        <div className="mt-3 flex h-9 items-center justify-between rounded-lg border border-ink-200 bg-[#FCFCFA] px-3">
          <span className="text-[10.5px] text-ink-400">Enter credit limit</span>
          <span className="text-[10px] text-ink-400">credits / month</span>
        </div>
        <div className="mt-3 flex justify-end">
          <Button variant="outline" size="sm" className="rounded-lg border border-ink-200 px-3 py-1.5 text-[10.5px] font-medium text-ink-600 h-auto">
            Save
          </Button>
        </div>
      </Card>

      <Card className="p-4">
        <p className="text-[12px] font-medium">Notifications</p>
        <div className="mt-2 space-y-2.5">
          {[
            ["Daily leads email", true],
            ["Daily conversations email", false],
            ["Escalation alerts", true],
          ].map(([label, on]) => (
            <div key={label as string} className="flex items-center justify-between">
              <span className="text-[10.5px] text-ink-600">{label as string}</span>
              <Toggle defaultOn={Boolean(on)} label={label as string} />
            </div>
          ))}
        </div>
      </Card>

      <Card className="border-red-200/70 p-4">
        <p className="text-[12px] font-medium text-red-700">Danger zone</p>
        <Divider className="my-3" />
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-medium">Delete all conversations</p>
              <p className="text-[9.5px] text-ink-400">Permanently removes chat history for this agent.</p>
            </div>
            <Button variant="outline" size="sm" className="rounded-lg border border-red-200 px-2.5 py-1.5 text-[10px] font-medium text-red-600 hover:bg-red-50 h-auto">
              Delete
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-medium">Delete agent</p>
              <p className="text-[9.5px] text-ink-400">Removes sources, contacts, tickets, and tests.</p>
            </div>
            <Button variant="outline" size="sm" className="rounded-lg border border-red-200 px-2.5 py-1.5 text-[10px] font-medium text-red-600 hover:bg-red-50 h-auto">
              Delete agent
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
