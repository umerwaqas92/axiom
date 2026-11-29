"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Globe, MoreHorizontal, Pencil, Play, Plus, Radio, Trash2 } from "lucide-react";

import { Badge, Card, PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Integration = {
  id: string;
  name: string;
  url: string;
  events: string[];
  enabled: boolean;
  last_status: string;
  deliveries: number;
  created_at: string;
};
type Draft = {
  id?: string;
  name: string;
  url: string;
  events: string[];
  enabled: boolean;
};
type Delivery = {
  id: number;
  event: string;
  status: string;
  response: string;
  created_at: string;
};

const events: { id: string; label: string; description: string }[] = [
  { id: "conversation.created", label: "New conversation", description: "A visitor starts a chat" },
  { id: "conversation.escalated", label: "Escalated", description: "A conversation is marked for your team" },
  { id: "message.staff", label: "Teammate reply", description: "Someone replies from the Helpdesk inbox" },
  { id: "lead.captured", label: "Lead captured", description: "A lead action stores a name and email" },
];

function eventLabel(id: string) {
  return events.find((event) => event.id === id)?.label ?? id;
}

export default function IntegrationsPage() {
  const { workspace } = useAuth();
  const { agent } = useParams<{ agent: string }>();
  const base = workspace ? `/v1/workspaces/${workspace.id}/agents/${agent}/integrations` : "";

  const [items, setItems] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState<Draft>();
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState<Integration>();
  const [testResult, setTestResult] = useState<{ status: string; response: string }>();
  const [runsOf, setRunsOf] = useState<Integration>();
  const [runs, setRuns] = useState<Delivery[]>([]);
  const [runsLoading, setRunsLoading] = useState(false);

  const load = useCallback(async () => {
    if (!base) return;
    setLoading(true);
    try {
      const result = await api<{ integrations: Integration[] }>(base);
      setItems(result.integrations || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load integrations");
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setDraft({ name: "", url: "", events: ["conversation.escalated"], enabled: true });
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!draft || !base) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api(draft.id ? `${base}/${draft.id}` : base, {
        method: draft.id ? "PUT" : "POST",
        body: JSON.stringify({
          name: draft.name,
          url: draft.url,
          events: draft.events,
          enabled: draft.enabled,
        }),
      });
      setDraft(undefined);
      setNotice(draft.id ? "Integration updated." : "Integration created.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save integration");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(item: Integration, enabled: boolean) {
    setItems((current) => current.map((row) => (row.id === item.id ? { ...row, enabled } : row)));
    try {
      await api(`${base}/${item.id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: item.name,
          url: item.url,
          events: item.events,
          enabled,
        }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update integration");
      setItems((current) => current.map((row) => (row.id === item.id ? { ...row, enabled: !enabled } : row)));
    }
  }

  async function remove(item: Integration) {
    if (!window.confirm(`Delete "${item.name}" and its delivery history?`)) return;
    try {
      await api(`${base}/${item.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete integration");
    }
  }

  async function runTest() {
    if (!testing) return;
    setBusy(true);
    setTestResult(undefined);
    try {
      const result = await api<{ status: string; response: string }>(`${base}/${testing.id}/test`, {
        method: "POST",
      });
      setTestResult(result);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the test event");
    } finally {
      setBusy(false);
    }
  }

  async function openRuns(item: Integration) {
    setRunsOf(item);
    setRuns([]);
    setRunsLoading(true);
    try {
      const result = await api<{ deliveries: Delivery[] }>(`${base}/${item.id}/deliveries`);
      setRuns(result.deliveries || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load deliveries");
    } finally {
      setRunsLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1000px] space-y-4">
      <PageHeader
        title="Integrations"
        description="Send conversation events to your own systems and inspect every delivery."
        actions={
          <Button
            size="sm"
            onClick={openCreate}
            className="h-8 gap-1.5 bg-ink-900 text-[11px] text-white hover:bg-ink-800"
          >
            <Plus className="h-3.5 w-3.5" /> Add integration
          </Button>
        }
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

      <Card className="flex items-start gap-3 p-4">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
          <Radio className="h-4 w-4" />
        </span>
        <div>
          <p className="text-[11.5px] font-medium">Outbound webhooks</p>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-500">
            Axiom POSTs a JSON body to your endpoint when a selected event happens. Every attempt is
            logged here with its status and response, so you can debug deliveries. No inbound OAuth
            connectors are configured yet.
          </p>
        </div>
      </Card>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {events.map((event) => (
          <Card key={event.id} className="p-3">
            <p className="text-[10.5px] font-medium">{event.label}</p>
            <p className="mt-0.5 text-[9.5px] leading-relaxed text-ink-400">{event.description}</p>
            <p className="mt-1.5 truncate font-mono text-[9px] text-ink-400">{event.id}</p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-ink-200/80 px-4 py-2.5">
          <p className="text-[11.5px] font-medium">Webhooks</p>
          <Badge>{items.length}</Badge>
        </div>
        {loading ? (
          <p className="p-6 text-center text-[12px] text-ink-400">Loading integrations…</p>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-[12px] text-ink-400">
            No integrations yet. Add a webhook to send escalation and lead events to your stack.
          </p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {items.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-ink-200 bg-ink-50 text-ink-500">
                  <Globe className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-[12.5px] font-medium text-ink-800">{item.name}</p>
                    {item.last_status && (
                      <Badge tone={item.last_status === "ok" ? "success" : "danger"}>
                        Last {item.last_status}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 truncate font-mono text-[9.5px] text-ink-400">{item.url}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {item.events.map((event) => (
                      <Badge key={event} className="text-[9px]">
                        {eventLabel(event)}
                      </Badge>
                    ))}
                  </div>
                </div>
                <span className="text-[10px] text-ink-400">{item.deliveries} deliveries</span>
                <Switch
                  aria-label={`Enable ${item.name}`}
                  checked={item.enabled}
                  onCheckedChange={(value) => void toggle(item, value)}
                />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label="Integration actions" className="h-7 w-7">
                      <MoreHorizontal className="h-3.5 w-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuItem
                      onClick={() =>
                        setDraft({
                          id: item.id,
                          name: item.name,
                          url: item.url,
                          events: item.events,
                          enabled: item.enabled,
                        })
                      }
                    >
                      <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        setTesting(item);
                        setTestResult(undefined);
                      }}
                    >
                      <Play className="mr-2 h-3.5 w-3.5" /> Send test event
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => void openRuns(item)}>
                      <Radio className="mr-2 h-3.5 w-3.5" /> Deliveries
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => void remove(item)} className="text-red-700 focus:text-red-700">
                      <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Dialog open={!!draft} onOpenChange={(open) => !open && !busy && setDraft(undefined)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit integration" : "Add integration"}</DialogTitle>
            <DialogDescription>
              Axiom sends a JSON POST for each selected event. Keep the endpoint idempotent.
            </DialogDescription>
          </DialogHeader>
          {draft && (
            <form onSubmit={save} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="integration-name">Name</Label>
                <Input
                  id="integration-name"
                  required
                  maxLength={80}
                  placeholder="Ops webhook"
                  value={draft.name}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="integration-url">Webhook URL</Label>
                <Input
                  id="integration-url"
                  required
                  placeholder="https://hooks.example.com/axiom"
                  value={draft.url}
                  onChange={(event) => setDraft({ ...draft, url: event.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Events</Label>
                <div className="space-y-1.5 rounded-lg border border-ink-200 p-3">
                  {events.map((event) => {
                    const checked = draft.events.includes(event.id);
                    return (
                      <div key={event.id} className="flex items-start gap-2">
                        <Checkbox
                          id={`event-${event.id}`}
                          checked={checked}
                          onCheckedChange={(value) =>
                            setDraft({
                              ...draft,
                              events: value
                                ? [...draft.events, event.id]
                                : draft.events.filter((id) => id !== event.id),
                            })
                          }
                          className="mt-0.5"
                        />
                        <Label
                          htmlFor={`event-${event.id}`}
                          className="cursor-pointer font-normal"
                        >
                          <span className="block text-[11.5px] font-medium">{event.label}</span>
                          <span className="block text-[9.5px] text-ink-400">{event.description}</span>
                        </Label>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-ink-100 px-3 py-2.5">
                <div>
                  <p className="text-[11.5px] font-medium">Enabled</p>
                  <p className="text-[10px] text-ink-400">Disabled webhooks receive no events.</p>
                </div>
                <Switch
                  aria-label="Enabled"
                  checked={draft.enabled}
                  onCheckedChange={(value) => setDraft({ ...draft, enabled: value })}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDraft(undefined)} disabled={busy}>
                  Cancel
                </Button>
                <Button type="submit" disabled={busy || !draft.name.trim() || !draft.url.trim() || draft.events.length === 0}>
                  {busy ? "Saving…" : draft.id ? "Save changes" : "Create integration"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!testing} onOpenChange={(open) => !open && setTesting(undefined)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Test “{testing?.name}”</DialogTitle>
            <DialogDescription>Sends a test payload and records the attempt.</DialogDescription>
          </DialogHeader>
          {testResult && (
            <div className="space-y-1">
              <Badge tone={testResult.status === "ok" ? "success" : "danger"}>{testResult.status}</Badge>
              <pre className="max-h-52 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-ink-50 p-3 text-[10.5px] text-ink-600">
                {testResult.response}
              </pre>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setTesting(undefined)} disabled={busy}>
              Close
            </Button>
            <Button onClick={() => void runTest()} disabled={busy} className="gap-1.5">
              <Play className="h-3.5 w-3.5" /> {busy ? "Sending…" : "Send test event"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!runsOf} onOpenChange={(open) => !open && setRunsOf(undefined)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Deliveries · {runsOf?.name}</DialogTitle>
            <DialogDescription>Recent webhook attempts, newest first.</DialogDescription>
          </DialogHeader>
          {runsLoading ? (
            <p className="py-6 text-center text-[12px] text-ink-400">Loading deliveries…</p>
          ) : runs.length === 0 ? (
            <p className="py-6 text-center text-[12px] text-ink-400">No deliveries yet.</p>
          ) : (
            <ul className="max-h-[60vh] space-y-2 overflow-y-auto">
              {runs.map((run) => (
                <li key={run.id} className="rounded-lg border border-ink-100 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={run.status === "ok" ? "success" : "danger"}>{run.status}</Badge>
                    <span className="font-mono text-[10px] text-ink-500">{run.event}</span>
                    <span className="text-[10px] text-ink-400">
                      {new Date(run.created_at).toLocaleString()}
                    </span>
                  </div>
                  <pre className="mt-1.5 max-h-28 overflow-auto whitespace-pre-wrap break-words rounded bg-ink-50 p-2 text-[10px] text-ink-600">
                    {run.response}
                  </pre>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
