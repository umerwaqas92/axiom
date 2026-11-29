"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  ChevronRight,
  Globe,
  Lock,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Zap,
} from "lucide-react";

import { Badge, Card, PageHeader } from "@/components/dashboard/ui";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Kind = "webhook" | "collect_lead" | "widget";
type Action = {
  id: string;
  name: string;
  description: string;
  kind: Kind;
  url: string;
  method: "POST" | "GET";
  widget_id: string | null;
  enabled: boolean;
  last_status: string;
  runs: number;
  created_at: string;
};
type Draft = {
  id?: string;
  name: string;
  description: string;
  kind: Kind;
  url: string;
  method: "POST" | "GET";
  widget_id: string | null;
  enabled: boolean;
};
type WidgetOption = { id: string; name: string; title: string; kind: string };
type Run = { id: number; status: string; request: string; response: string; created_at: string };

const templates: {
  name: string;
  description: string;
  kind?: Kind;
  icon: typeof Zap;
  soon?: boolean;
}[] = [
  {
    name: "Call API",
    description: "Call your API during a conversation and use the result in the reply.",
    kind: "webhook",
    icon: Globe,
  },
  {
    name: "Collect leads",
    description: "Capture a visitor's name and email when they want a callback or quote.",
    kind: "collect_lead",
    icon: UserPlus,
  },
  { name: "Escalations", description: "Create a support ticket when a customer needs a human.", icon: ChevronRight, soon: true },
  { name: "Stripe", description: "Handle billing, invoices, and subscription questions.", icon: Lock, soon: true },
  { name: "Shopify", description: "Answer order questions and provide delivery updates.", icon: Lock, soon: true },
  { name: "Custom form", description: "Collect structured information with a form.", icon: Lock, soon: true },
];

function emptyDraft(kind: Kind, name: string, description: string): Draft {
  return { name, description, kind, url: "", method: "POST", widget_id: null, enabled: true };
}

export default function ActionsPage() {
  const { workspace } = useAuth();
  const params = useParams<{ agent: string }>();
  const base = workspace ? `/v1/workspaces/${workspace.id}/agents/${params.agent}/actions` : "";

  const [actions, setActions] = useState<Action[]>([]);
  const [widgets, setWidgets] = useState<WidgetOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [draft, setDraft] = useState<Draft>();
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState<Action>();
  const [testInput, setTestInput] = useState("");
  const [testResult, setTestResult] = useState<{ status: string; response: string }>();
  const [runsOf, setRunsOf] = useState<Action>();
  const [runs, setRuns] = useState<Run[]>([]);

  const load = useCallback(async () => {
    if (!base) return;
    setLoading(true);
    try {
      const [result, widgetResult] = await Promise.all([
        api<{ actions: Action[] }>(base),
        api<{ widgets: WidgetOption[] }>(`${base.replace(/\/actions$/, "")}/widgets`).catch(() => ({ widgets: [] })),
      ]);
      setActions(result.actions || []);
      setWidgets(widgetResult.widgets || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load actions");
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(
    () =>
      actions.filter(
        (item) =>
          (filter === "all" || item.kind === filter) &&
          `${item.name} ${item.description} ${item.url}`.toLowerCase().includes(query.toLowerCase())
      ),
    [actions, filter, query]
  );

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
          description: draft.description,
          kind: draft.kind,
          url: draft.kind === "webhook" ? draft.url : "",
          method: draft.method,
          widget_id: draft.kind === "widget" ? draft.widget_id : null,
          enabled: draft.enabled,
        }),
      });
      setDraft(undefined);
      setNotice(draft.id ? "Action updated." : "Action created.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save action");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(item: Action, enabled: boolean) {
    setActions((current) => current.map((row) => (row.id === item.id ? { ...row, enabled } : row)));
    try {
      await api(`${base}/${item.id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: item.name,
          description: item.description,
          kind: item.kind,
          url: item.url,
          method: item.method,
          enabled,
        }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update action");
      setActions((current) => current.map((row) => (row.id === item.id ? { ...row, enabled: !enabled } : row)));
    }
  }

  async function remove(item: Action) {
    if (!window.confirm(`Delete "${item.name}" and its run history?`)) return;
    try {
      await api(`${base}/${item.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete action");
    }
  }

  async function runTest() {
    if (!testing) return;
    setBusy(true);
    setTestResult(undefined);
    setError("");
    try {
      const result = await api<{ status: string; response: string }>(`${base}/${testing.id}/test`, {
        method: "POST",
        body: JSON.stringify({ input: testInput }),
      });
      setTestResult(result);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not run action");
    } finally {
      setBusy(false);
    }
  }

  async function openRuns(item: Action) {
    setRunsOf(item);
    setRuns([]);
    try {
      const result = await api<{ runs: Run[] }>(`${base}/${item.id}/runs`);
      setRuns(result.runs || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load runs");
    }
  }

  return (
    <div className="mx-auto max-w-[1100px] space-y-4">
      <PageHeader
        title="Actions"
        description="Let the agent do things, not just talk: call your API, capture leads, and hand off to people."
        actions={
          <Button
            size="sm"
            onClick={() => setDraft(emptyDraft("webhook", "", ""))}
            className="h-8 gap-1.5 bg-ink-900 text-[11px] text-white hover:bg-ink-800"
          >
            <Plus className="h-3.5 w-3.5" /> Create action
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

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {templates.map((template) => {
          const Icon = template.icon;
          return (
            <Card key={template.name} className="flex flex-col p-4">
              <span className="grid h-7 w-7 place-items-center rounded-md border border-ink-200 bg-ink-50 text-ink-600">
                <Icon className="h-3.5 w-3.5" />
              </span>
              <p className="mt-2 flex items-center gap-1.5 text-[12px] font-medium">
                {template.name}
                {template.soon && <Badge className="text-[9px]">Soon</Badge>}
              </p>
              <p className="mt-0.5 flex-1 text-[10.5px] leading-relaxed text-ink-500">
                {template.description}
              </p>
              <div className="mt-3">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={template.soon}
                  onClick={() =>
                    template.kind && setDraft(emptyDraft(template.kind, template.name, template.description))
                  }
                  className="h-7 text-[10.5px]"
                >
                  {template.kind === "webhook"
                    ? "Call API"
                    : template.kind === "collect_lead"
                    ? "Collect leads"
                    : "Not connected"}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[190px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
          <Input
            aria-label="Search actions"
            placeholder="Search actions"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-9 pl-8 text-[12px]"
          />
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger aria-label="Filter actions" className="h-9 w-[140px] text-[12px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="webhook">Call API</SelectItem>
            <SelectItem value="collect_lead">Collect leads</SelectItem>
          </SelectContent>
        </Select>
        <Badge className="ml-auto">{actions.length} actions</Badge>
      </div>

      <Card className="overflow-hidden">
        {loading ? (
          <p className="p-6 text-center text-[12px] text-ink-400">Loading actions…</p>
        ) : visible.length === 0 ? (
          <p className="p-8 text-center text-[12px] text-ink-400">
            {actions.length === 0
              ? "No actions yet. Start from a template above."
              : "No actions match this filter."}
          </p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {visible.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-ink-200 bg-ink-50 text-ink-500">
                  {item.kind === "webhook" ? <Globe className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-[12.5px] font-medium text-ink-800">{item.name}</p>
                    <Badge tone={item.kind === "webhook" ? "accent" : "violet"}>
                      {item.kind === "webhook" ? "Call API" : item.kind === "collect_lead" ? "Collect lead" : "Show widget"}
                    </Badge>
                    {item.last_status && (
                      <Badge tone={item.last_status === "ok" ? "success" : "danger"}>
                        Last run {item.last_status}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-[10.5px] text-ink-500">
                    {item.description || "No description yet."}
                  </p>
                  {item.kind === "webhook" && (
                    <p className="mt-0.5 truncate font-mono text-[9.5px] text-ink-400">
                      {item.method} {item.url}
                    </p>
                  )}
                  {item.kind === "widget" && (
                    <p className="mt-0.5 truncate text-[9.5px] text-ink-400">
                      {widgets.find((widget) => widget.id === item.widget_id)?.title || "Widget removed"}
                    </p>
                  )}
                </div>
                <span className="text-[10px] text-ink-400">{item.runs} runs</span>
                <Switch
                  aria-label={`Enable ${item.name}`}
                  checked={item.enabled}
                  onCheckedChange={(value) => void toggle(item, value)}
                />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label="Action actions" className="h-7 w-7">
                      <MoreHorizontal className="h-3.5 w-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuItem
                      onClick={() =>
                        setDraft({
                          id: item.id,
                          name: item.name,
                          description: item.description,
                          kind: item.kind,
                          url: item.url,
                          method: item.method,
                          widget_id: item.widget_id,
                          enabled: item.enabled,
                        })
                      }
                    >
                      <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => void openRuns(item)}>
                      <ChevronRight className="mr-2 h-3.5 w-3.5" /> View runs
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        setTesting(item);
                        setTestInput("");
                        setTestResult(undefined);
                      }}
                    >
                      <Play className="mr-2 h-3.5 w-3.5" /> Test action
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

      <Dialog open={!!draft} onOpenChange={(open) => !open && setDraft(undefined)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit action" : "Create action"}</DialogTitle>
            <DialogDescription>
              Enabled actions are offered to the model as tools during chat.
            </DialogDescription>
          </DialogHeader>
          {draft && (
            <form onSubmit={save} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="action-name">Name</Label>
                  <Input
                    id="action-name"
                    required
                    maxLength={80}
                    value={draft.name}
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="action-kind">Type</Label>
                  <Select
                    value={draft.kind}
                    onValueChange={(value) => setDraft({ ...draft, kind: value as Kind })}
                  >
                    <SelectTrigger id="action-kind" aria-label="Action type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="webhook">Call API</SelectItem>
                      <SelectItem value="collect_lead">Collect lead</SelectItem>
                      <SelectItem value="widget">Show widget</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {draft.kind === "widget" && (
                <div className="space-y-1.5">
                  <Label htmlFor="action-widget">Widget</Label>
                  <Select
                    value={draft.widget_id ?? ""}
                    onValueChange={(value) => setDraft({ ...draft, widget_id: value })}
                  >
                    <SelectTrigger id="action-widget" aria-label="Widget to show">
                      <SelectValue placeholder="Choose a widget" />
                    </SelectTrigger>
                    <SelectContent>
                      {widgets.length === 0 ? (
                        <SelectItem value="none" disabled>
                          No widgets yet — create one first
                        </SelectItem>
                      ) : (
                        widgets.map((widget) => (
                          <SelectItem key={widget.id} value={widget.id}>
                            {widget.title} ({widget.kind})
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  <p className="text-[10px] text-ink-400">
                    The agent shows this widget under its reply when it calls the action.
                  </p>
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="action-description">When should the agent use it?</Label>
                <Textarea
                  id="action-description"
                  rows={3}
                  maxLength={500}
                  placeholder="Look up an order's shipping status. Call whenever a customer asks where their order is."
                  value={draft.description}
                  onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                />
              </div>
              {draft.kind === "webhook" && (
                <div className="grid gap-3 sm:grid-cols-[110px_1fr]">
                  <div className="space-y-1.5">
                    <Label htmlFor="action-method">Method</Label>
                    <Select
                      value={draft.method}
                      onValueChange={(value) => setDraft({ ...draft, method: value as "POST" | "GET" })}
                    >
                      <SelectTrigger id="action-method" aria-label="HTTP method">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="POST">POST</SelectItem>
                        <SelectItem value="GET">GET</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="action-url">Endpoint URL</Label>
                    <Input
                      id="action-url"
                      required
                      placeholder="https://api.example.com/orders"
                      value={draft.url}
                      onChange={(event) => setDraft({ ...draft, url: event.target.value })}
                    />
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between rounded-lg border border-ink-100 px-3 py-2.5">
                <div>
                  <p className="text-[11.5px] font-medium">Enabled</p>
                  <p className="text-[10px] text-ink-400">Disabled actions are not offered to the model.</p>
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
                <Button
                  type="submit"
                  disabled={busy || !draft.name.trim() || (draft.kind === "widget" && !draft.widget_id)}
                >
                  {busy ? "Saving…" : draft.id ? "Save changes" : "Create action"}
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
            <DialogDescription>
              Runs the action now and records the attempt in its run history.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="action-input">
                {testing?.kind === "webhook" ? "Request input" : "Notes (name and email are collected in chat)"}
              </Label>
              <Textarea
                id="action-input"
                rows={3}
                value={testInput}
                onChange={(event) => setTestInput(event.target.value)}
                placeholder={testing?.kind === "webhook" ? "ORD-1234" : "Test lead"}
              />
            </div>
            {testResult && (
              <div className="space-y-1">
                <Badge tone={testResult.status === "ok" ? "success" : "danger"}>{testResult.status}</Badge>
                <pre className="max-h-52 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-ink-50 p-3 text-[10.5px] text-ink-600">
                  {testResult.response}
                </pre>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTesting(undefined)} disabled={busy}>
              Close
            </Button>
            <Button onClick={() => void runTest()} disabled={busy} className="gap-1.5">
              <Play className="h-3.5 w-3.5" /> {busy ? "Running…" : "Run action"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!runsOf} onOpenChange={(open) => !open && setRunsOf(undefined)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Run history · {runsOf?.name}</DialogTitle>
            <DialogDescription>Recent invocations, newest first.</DialogDescription>
          </DialogHeader>
          {runs.length === 0 ? (
            <p className="py-6 text-center text-[12px] text-ink-400">No runs yet.</p>
          ) : (
            <ul className="max-h-[60vh] space-y-2 overflow-y-auto">
              {runs.map((run) => (
                <li key={run.id} className="rounded-lg border border-ink-100 p-3">
                  <div className="flex items-center gap-2">
                    <Badge tone={run.status === "ok" ? "success" : "danger"}>{run.status}</Badge>
                    <span className="text-[10px] text-ink-400">
                      {new Date(run.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-[10px] text-ink-500">{run.request}</p>
                  <pre className="mt-1 max-h-28 overflow-auto whitespace-pre-wrap break-words rounded bg-ink-50 p-2 text-[10px] text-ink-600">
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
