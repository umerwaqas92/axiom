"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Bot, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";

import { AgentDialog } from "@/components/dashboard/agent-dialog";
import { Badge, Card, PageHeader, cn } from "@/components/dashboard/ui";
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
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { useAgents } from "@/lib/agents";
import { useAuth } from "@/lib/auth";

export default function AgentsPage() {
  const { workspace } = useAuth();
  const { agents, loading, error, refresh } = useAgents();

  const [open, setOpen] = useState(false);
  const [rename, setRename] = useState<{ id: string; name: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; name: string } | null>(null);
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);

  const credits = agents.reduce((sum, agent) => sum + agent.credits, 0);
  const conversations = agents.reduce((sum, agent) => sum + agent.conversations, 0);

  async function renameAgent() {
    if (!workspace || !rename?.name.trim()) return;
    setBusy(true);
    setActionError("");
    try {
      await api(`/v1/workspaces/${workspace.id}/agents/${rename.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name: rename.name.trim() }),
      });
      setRename(null);
      await refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Could not rename agent");
    } finally {
      setBusy(false);
    }
  }

  async function deleteAgent() {
    if (!workspace || !confirmDelete) return;
    setBusy(true);
    setActionError("");
    try {
      await api(`/v1/workspaces/${workspace.id}/agents/${confirmDelete.id}`, {
        method: "DELETE",
      });
      setConfirmDelete(null);
      await refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Could not delete agent");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1100px] space-y-5">
      <PageHeader
        title="Agents"
        description="One agent per job. Shared knowledge, separate channels."
        actions={
          <Button size="sm" onClick={() => setOpen(true)} className="h-9 px-3">
            <Plus className="h-3.5 w-3.5" /> New AI agent
          </Button>
        }
      />

      <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-6">
          <div>
            <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400">Credits used</p>
            <p className="mt-1 text-[15px] font-semibold">{credits}</p>
          </div>
          <div className="hidden h-8 w-px bg-ink-200/80 sm:block" />
          <div>
            <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400">Conversations</p>
            <p className="mt-1 text-[15px] font-semibold">{conversations}</p>
          </div>
          <div className="hidden h-8 w-px bg-ink-200/80 md:block" />
          <div className="hidden md:block">
            <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400">Agents</p>
            <p className="mt-1 text-[15px] font-semibold">{agents.length}</p>
          </div>
          <div className="hidden h-8 w-px bg-ink-200/80 lg:block" />
          <div className="hidden lg:block">
            <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400">Workspace</p>
            <Link
              href="/dashboard/usage"
              className="mt-1 block text-[11px] font-medium text-accent-dark hover:underline"
            >
              View usage details
            </Link>
          </div>
        </div>
        <Button asChild variant="outline" size="sm" className="h-9 shrink-0 px-3">
          <Link href="/dashboard/billing">
            Manage plan <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </Card>

      {(error || actionError) && (
        <Card className="border-red-200 bg-red-50/60 p-3 text-[11.5px] text-red-700">
          <p role="alert">{error || actionError}</p>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {loading &&
          [0, 1, 2].map((i) => (
            <Card key={i} className="space-y-4 p-4">
              <div className="flex items-center gap-2.5">
                <Skeleton className="h-9 w-9 rounded-xl" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-2.5 w-20" />
                </div>
              </div>
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-3 w-24" />
            </Card>
          ))}

        {!loading &&
          agents.map((agent) => {
            const live = agent.status === "live";
            return (
              <Card key={agent.id} className="flex h-full flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-ink-900 text-white">
                      <Bot className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <Link
                        href={`/dashboard/${agent.id}/playground`}
                        className="block truncate text-[13.5px] font-semibold hover:underline"
                      >
                        {agent.name}
                      </Link>
                      <p className="truncate text-[10px] text-ink-400">{agent.role}</p>
                    </div>
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Options for ${agent.name}`}
                        className="h-7 w-7 shrink-0 text-ink-400"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-40">
                      <DropdownMenuItem
                        onSelect={() => setRename({ id: agent.id, name: agent.name })}
                      >
                        <Pencil className="h-3.5 w-3.5" /> Rename
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href={`/dashboard/${agent.id}/settings`}>Settings</Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onSelect={() => setConfirmDelete({ id: agent.id, name: agent.name })}
                        className="text-red-600 focus:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <Badge tone={live ? "success" : "warning"}>
                    <span
                      className={cn(
                        "h-1 w-1 rounded-full",
                        live ? "bg-emerald-500" : "bg-amber-500"
                      )}
                    />
                    {live ? "Live" : "Draft"}
                  </Badge>
                  <span className="truncate text-[9.5px] text-ink-400">
                    Created{" "}
                    {new Date(agent.created_at).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-ink-200/70 bg-[#FCFCFA] p-2.5">
                    <p className="text-[9px] uppercase tracking-[0.1em] text-ink-400">Credits</p>
                    <p className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em]">
                      {agent.credits}
                    </p>
                  </div>
                  <div className="rounded-lg border border-ink-200/70 bg-[#FCFCFA] p-2.5">
                    <p className="text-[9px] uppercase tracking-[0.1em] text-ink-400">
                      Conversations
                    </p>
                    <p className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em]">
                      {agent.conversations}
                    </p>
                  </div>
                </div>

                <div className="mt-auto flex items-center justify-between border-t border-ink-200/70 pt-3">
                  <Button
                    asChild
                    variant="link"
                    size="sm"
                    className="h-auto gap-1 p-0 text-[11px] font-medium text-ink-700"
                  >
                    <Link href={`/dashboard/${agent.id}/playground`}>
                      Open agent <ArrowRight className="h-3 w-3" />
                    </Link>
                  </Button>
                  <span className="text-[10px] text-ink-400">Draft configuration</span>
                </div>
              </Card>
            );
          })}

        {!loading && agents.length === 0 && (
          <Card className="flex min-h-[240px] flex-col items-center justify-center gap-2 border-dashed border-ink-300 bg-white/40 p-6 text-center md:col-span-2 xl:col-span-3">
            <span className="grid h-10 w-10 place-items-center rounded-full border border-ink-200 bg-white text-ink-500">
              <Bot className="h-4 w-4" />
            </span>
            <p className="text-[12.5px] font-medium text-ink-700">No agents yet</p>
            <p className="max-w-[260px] text-[10.5px] leading-relaxed text-ink-400">
              Create your first agent, then add instructions and knowledge.
            </p>
            <Button size="sm" className="mt-1" onClick={() => setOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Create an agent
            </Button>
          </Card>
        )}
      </div>

      <Dialog open={!!rename} onOpenChange={(next) => !next && setRename(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Rename agent</DialogTitle>
            <DialogDescription>
              Change the display name. Knowledge and channels stay the same.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void renameAgent();
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="rename-agent">Agent name</Label>
              <Input
                id="rename-agent"
                autoFocus
                maxLength={80}
                value={rename?.name ?? ""}
                onChange={(e) =>
                  setRename(rename ? { ...rename, name: e.target.value } : rename)
                }
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRename(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy || !rename?.name.trim()}>
                {busy ? "Saving…" : "Save name"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!confirmDelete}
        onOpenChange={(next) => !next && setConfirmDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{confirmDelete?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the agent, its sources, conversations, tests, and versions. This
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(event) => {
                event.preventDefault();
                void deleteAgent();
              }}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {busy ? "Deleting…" : "Delete agent"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AgentDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}
