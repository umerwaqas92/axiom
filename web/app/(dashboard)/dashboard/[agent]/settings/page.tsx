"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { Badge, Card, PageHeader } from "@/components/dashboard/ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { useAgents, type Agent } from "@/lib/agents";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Source = { bytes: number };

export default function AgentSettingsPage() {
  const router = useRouter();
  const { workspace } = useAuth();
  const { refresh } = useAgents();
  const { agent } = useParams<{ agent: string }>();

  const [data, setData] = useState<Agent>();
  const [sources, setSources] = useState<Source[]>([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const base = workspace ? `/v1/workspaces/${workspace.id}/agents/${agent}` : "";

  useEffect(() => {
    if (!base) return;
    let active = true;
    setLoading(true);
    Promise.all([api<Agent>(base), api<{ sources: Source[] }>(base + "/sources")])
      .then(([found, result]) => {
        if (!active) return;
        setData(found);
        setName(found.name);
        setSources(result.sources);
        setError("");
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load agent");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [base]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!base || !name.trim() || name.trim() === data?.name) return;
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const updated = await api<Agent>(base, {
        method: "PATCH",
        body: JSON.stringify({ name: name.trim() }),
      });
      setData(updated);
      setName(updated.name);
      setMessage("Settings saved.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save settings");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!base) return;
    setDeleting(true);
    setError("");
    try {
      await api(base, { method: "DELETE" });
      await refresh();
      router.push("/dashboard");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete agent");
      setDeleting(false);
      setConfirming(false);
    }
  }

  const live = data?.status === "live";
  const bytes = sources.reduce((sum, row) => sum + row.bytes, 0);

  return (
    <div className="mx-auto max-w-[900px] space-y-4">
      <PageHeader
        title="Settings"
        description="Agent-level configuration and limits."
      />

      {error && (
        <Card className="border-red-200 bg-red-50/60 p-3 text-[11.5px] text-red-700">
          <p role="alert">{error}</p>
        </Card>
      )}

      {loading && !data ? (
        <Card className="space-y-4 p-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-20 w-full" />
        </Card>
      ) : (
        data && (
          <>
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[12px] font-medium">Agent details</p>
                  <p className="text-[10px] text-ink-400">Basic information about the agent.</p>
                </div>
                <Badge tone={live ? "success" : "warning"}>
                  <span
                    className={cn("h-1 w-1 rounded-full", live ? "bg-emerald-500" : "bg-amber-500")}
                  />
                  {live ? "Live" : "Draft"}
                </Badge>
              </div>

              <form onSubmit={save} className="mt-4 space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="agent-name">Name</Label>
                  <div className="flex gap-2">
                    <Input
                      id="agent-name"
                      value={name}
                      maxLength={80}
                      onChange={(e) => setName(e.target.value)}
                      className="h-9 rounded-lg text-[11.5px]"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      className="h-9 shrink-0"
                      disabled={saving || !name.trim() || name.trim() === data.name}
                    >
                      {saving ? "Saving…" : "Save"}
                    </Button>
                  </div>
                  {message && (
                    <p role="status" className="text-[10px] text-emerald-700">
                      {message}
                    </p>
                  )}
                </div>
              </form>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-ink-200/70 bg-[#FCFCFA] p-3">
                  <p className="text-[9px] uppercase tracking-[0.12em] text-ink-400">Agent ID</p>
                  <p className="mt-1 break-all font-mono text-[10px] text-ink-700">{data.id}</p>
                </div>
                <div className="rounded-xl border border-ink-200/70 bg-[#FCFCFA] p-3">
                  <p className="text-[9px] uppercase tracking-[0.12em] text-ink-400">Role</p>
                  <p className="mt-1 text-[10.5px] text-ink-700">{data.role}</p>
                </div>
                <div className="rounded-xl border border-ink-200/70 bg-[#FCFCFA] p-3">
                  <p className="text-[9px] uppercase tracking-[0.12em] text-ink-400">Knowledge</p>
                  <p className="mt-1 text-[10.5px] text-ink-700">
                    {sources.length} sources · {bytes.toLocaleString()} bytes
                  </p>
                </div>
                <div className="rounded-xl border border-ink-200/70 bg-[#FCFCFA] p-3">
                  <p className="text-[9px] uppercase tracking-[0.12em] text-ink-400">Created</p>
                  <p className="mt-1 text-[10.5px] text-ink-700">
                    {new Date(data.created_at).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
              </div>
            </Card>

            <Card className="border-red-200/70 p-4">
              <p className="text-[12px] font-medium text-red-700">Danger zone</p>
              <p className="mt-0.5 text-[10px] leading-relaxed text-ink-500">
                Deleting removes the agent, its sources, conversations, tests, and versions.
                This cannot be undone.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirming(true)}
                className="mt-3 border-red-200 text-red-600 hover:bg-red-50"
              >
                Delete agent
              </Button>
            </Card>
          </>
        )
      )}

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{data?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the agent and all of its data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(event) => {
                event.preventDefault();
                void remove();
              }}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {deleting ? "Deleting…" : "Delete agent"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
