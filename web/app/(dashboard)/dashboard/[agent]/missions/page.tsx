"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CalendarClock, MoreHorizontal, Pencil, Play, Plus, Target, Trash2 } from "lucide-react";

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

type Mission = {
  id: string;
  name: string;
  goal: string;
  schedule: "manual" | "hourly" | "daily" | "weekly";
  status: "active" | "paused";
  next_run_at: string | null;
  last_run_at: string | null;
  last_status: string;
  runs: number;
  created_at: string;
};
type Draft = {
  id?: string;
  name: string;
  goal: string;
  schedule: Mission["schedule"];
  active: boolean;
};
type MissionRun = { id: number; status: string; output: string; created_at: string };

function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={index} className="font-semibold text-ink-700">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={index}>{part}</span>
        )
      )}
    </>
  );
}

const scheduleLabel: Record<Mission["schedule"], string> = {
  manual: "Manual only",
  hourly: "Every hour",
  daily: "Every day",
  weekly: "Every week",
};

export default function MissionsPage() {
  const { workspace } = useAuth();
  const { agent } = useParams<{ agent: string }>();
  const base = workspace ? `/v1/workspaces/${workspace.id}/agents/${agent}/missions` : "";

  const [items, setItems] = useState<Mission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState<Draft>();
  const [busy, setBusy] = useState(false);
  const [runningID, setRunningID] = useState("");
  const [runsOf, setRunsOf] = useState<Mission>();
  const [runs, setRuns] = useState<MissionRun[]>([]);
  const [runsLoading, setRunsLoading] = useState(false);

  const load = useCallback(async () => {
    if (!base) return;
    setLoading(true);
    try {
      const result = await api<{ missions: Mission[] }>(base);
      setItems(result.missions || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load missions");
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setDraft({ name: "", goal: "", schedule: "weekly", active: true });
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
          goal: draft.goal,
          schedule: draft.schedule,
          status: draft.active ? "active" : "paused",
        }),
      });
      setDraft(undefined);
      setNotice(draft.id ? "Mission updated." : "Mission created.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save mission");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(item: Mission, active: boolean) {
    setItems((current) =>
      current.map((row) => (row.id === item.id ? { ...row, status: active ? "active" : "paused" } : row))
    );
    try {
      await api(`${base}/${item.id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: item.name,
          goal: item.goal,
          schedule: item.schedule,
          status: active ? "active" : "paused",
        }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update mission");
      await load();
    }
  }

  async function remove(item: Mission) {
    if (!window.confirm(`Delete "${item.name}" and its run history?`)) return;
    try {
      await api(`${base}/${item.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete mission");
    }
  }

  async function runNow(item: Mission) {
    setRunningID(item.id);
    setError("");
    setNotice("");
    try {
      const run = await api<MissionRun>(`${base}/${item.id}/run`, { method: "POST" });
      setNotice(run.status === "ok" ? `“${item.name}” finished. Open its runs to read the report.` : "The mission reported an error.");
      await load();
      if (runsOf?.id === item.id) {
        await openRuns(item);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not run the mission");
    } finally {
      setRunningID("");
    }
  }

  async function openRuns(item: Mission) {
    setRunsOf(item);
    setRuns([]);
    setRunsLoading(true);
    try {
      const result = await api<{ runs: MissionRun[] }>(`${base}/${item.id}/runs`);
      setRuns(result.runs || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load runs");
    } finally {
      setRunsLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1100px] space-y-4">
      <PageHeader
        title="Missions"
        description="Scheduled background jobs that review this agent and report what to fix."
        actions={
          <Button
            size="sm"
            onClick={openCreate}
            className="h-8 gap-1.5 bg-ink-900 text-[11px] text-white hover:bg-ink-800"
          >
            <Plus className="h-3.5 w-3.5" /> Create mission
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
          <Target className="h-4 w-4" />
        </span>
        <div>
          <p className="text-[11.5px] font-medium">How missions run</p>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-500">
            Active missions run in the background on their schedule (hourly, daily, or weekly) while
            the API is running. Each run reads live conversation, feedback, source, and test data, then
            writes a report with next steps. “Run now” executes one immediately.
          </p>
        </div>
      </Card>

      {loading ? (
        <Card className="p-8 text-center text-[12px] text-ink-400">Loading missions…</Card>
      ) : items.length === 0 ? (
        <Card className="grid place-items-center gap-3 px-6 py-12 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-ink-50 text-ink-500">
            <Target className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[13px] font-medium text-ink-700">No missions yet</p>
            <p className="mx-auto mt-1 max-w-md text-[11px] leading-relaxed text-ink-400">
              Create a recurring review, for example “Find the top knowledge gaps this week and write
              the Q&A sources we should add.”
            </p>
          </div>
          <Button size="sm" onClick={openCreate} className="gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Create mission
          </Button>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <Card key={item.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-[12.5px] font-medium">{item.name}</p>
                    <Badge tone={item.status === "active" ? "success" : "neutral"}>
                      {item.status === "active" ? "Active" : "Paused"}
                    </Badge>
                    <Badge className="gap-1">
                      <CalendarClock className="h-2.5 w-2.5" />
                      {scheduleLabel[item.schedule]}
                    </Badge>
                    {item.last_status && (
                      <Badge tone={item.last_status === "ok" ? "accent" : "danger"}>
                        Last run {item.last_status}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[10.5px] leading-relaxed text-ink-500">{item.goal}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[9.5px] text-ink-400">
                    <span>
                      Next run:{" "}
                      {item.next_run_at
                        ? new Date(item.next_run_at).toLocaleString()
                        : item.schedule === "manual"
                        ? "manual only"
                        : "paused"}
                    </span>
                    <span>Last run: {item.last_run_at ? new Date(item.last_run_at).toLocaleString() : "never"}</span>
                    <span>{item.runs} run{item.runs === 1 ? "" : "s"}</span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void runNow(item)}
                    disabled={runningID === item.id}
                    className="h-8 gap-1 text-[10.5px]"
                  >
                    <Play className="h-3 w-3" /> {runningID === item.id ? "Running…" : "Run now"}
                  </Button>
                  <Switch
                    aria-label={`Activate ${item.name}`}
                    checked={item.status === "active"}
                    onCheckedChange={(value) => void toggle(item, value)}
                  />
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label="Mission actions" className="h-7 w-7">
                        <MoreHorizontal className="h-3.5 w-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem
                        onClick={() =>
                          setDraft({
                            id: item.id,
                            name: item.name,
                            goal: item.goal,
                            schedule: item.schedule,
                            active: item.status === "active",
                          })
                        }
                      >
                        <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => void openRuns(item)}>
                        <CalendarClock className="mr-2 h-3.5 w-3.5" /> View runs
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => void runNow(item)}>
                        <Play className="mr-2 h-3.5 w-3.5" /> Run now
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => void remove(item)} className="text-red-700 focus:text-red-700">
                        <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!draft} onOpenChange={(open) => !open && !busy && setDraft(undefined)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit mission" : "Create mission"}</DialogTitle>
            <DialogDescription>
              The mission runs the agent with live data and writes a short report.
            </DialogDescription>
          </DialogHeader>
          {draft && (
            <form onSubmit={save} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="mission-name">Name</Label>
                <Input
                  id="mission-name"
                  required
                  maxLength={120}
                  placeholder="Weekly knowledge review"
                  value={draft.name}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mission-goal">Goal</Label>
                <Textarea
                  id="mission-goal"
                  required
                  rows={4}
                  maxLength={4000}
                  placeholder="Review the last week of conversations and list the top three Q&A sources to add."
                  value={draft.goal}
                  onChange={(event) => setDraft({ ...draft, goal: event.target.value })}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="mission-schedule">Schedule</Label>
                  <Select
                    value={draft.schedule}
                    onValueChange={(value) => setDraft({ ...draft, schedule: value as Mission["schedule"] })}
                  >
                    <SelectTrigger id="mission-schedule" aria-label="Mission schedule">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manual">Manual only</SelectItem>
                      <SelectItem value="hourly">Every hour</SelectItem>
                      <SelectItem value="daily">Every day</SelectItem>
                      <SelectItem value="weekly">Every week</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-ink-100 px-3 py-2.5">
                  <div>
                    <p className="text-[11.5px] font-medium">Active</p>
                    <p className="text-[9.5px] text-ink-400">Paused missions do not run on schedule.</p>
                  </div>
                  <Switch
                    aria-label="Active"
                    checked={draft.active}
                    onCheckedChange={(value) => setDraft({ ...draft, active: value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDraft(undefined)} disabled={busy}>
                  Cancel
                </Button>
                <Button type="submit" disabled={busy || !draft.name.trim() || !draft.goal.trim()}>
                  {busy ? "Saving…" : draft.id ? "Save changes" : "Create mission"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!runsOf} onOpenChange={(open) => !open && setRunsOf(undefined)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Runs · {runsOf?.name}</DialogTitle>
            <DialogDescription>Reports from the latest mission executions.</DialogDescription>
          </DialogHeader>
          {runsLoading ? (
            <p className="py-6 text-center text-[12px] text-ink-400">Loading runs…</p>
          ) : runs.length === 0 ? (
            <p className="py-6 text-center text-[12px] text-ink-400">No runs yet. Use “Run now”.</p>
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
                  <p className="mt-1.5 whitespace-pre-wrap text-[10.5px] leading-relaxed text-ink-600">
                    <RichText text={run.output} />
                  </p>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
