"use client";

import { useCallback, useEffect, useState } from "react";
import { UserPlus } from "lucide-react";

import { Avatar, Badge, Card, PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

type Member = {
  user_id: string;
  name: string;
  email: string;
  role: string;
  joined_at: string;
};
type WorkspaceDetail = {
  id: string;
  name: string;
  slug: string;
  plan: string;
  role: string;
  members: Member[];
};

const roleLabels: Record<string, string> = {
  owner: "Owner",
  member: "Member",
  support: "Support associate",
  viewer: "Viewer",
};
const roleTone: Record<string, "warning" | "accent" | "success" | "neutral"> = {
  owner: "warning",
  member: "accent",
  support: "success",
  viewer: "neutral",
};

export default function WorkspacePage() {
  const { workspace, user, signOut } = useAuth();
  const [detail, setDetail] = useState<WorkspaceDetail>();
  const [agents, setAgents] = useState(0);
  const [credits, setCredits] = useState(0);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addEmail, setAddEmail] = useState("");
  const [addRole, setAddRole] = useState("member");
  const [addBusy, setAddBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteText, setDeleteText] = useState("");

  const base = workspace ? `/v1/workspaces/${workspace.id}` : "";
  const isOwner = detail?.role === "owner";

  const load = useCallback(async () => {
    if (!base) return;
    setLoading(true);
    try {
      const [body, agentList, usage] = await Promise.all([
        api<WorkspaceDetail>(base),
        api<{ agents: { id: string }[] }>(`${base}/agents`),
        api<{ agents: { credits: number }[] }>(`${base}/usage`).catch(() => ({ agents: [] })),
      ]);
      setDetail(body);
      setName(body.name);
      setAgents(agentList.agents?.length ?? 0);
      setCredits(usage.agents?.reduce((sum, row) => sum + (row.credits || 0), 0) ?? 0);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load workspace");
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
    void load();
  }, [load]);

  async function rename(event: React.FormEvent) {
    event.preventDefault();
    if (!base || !name.trim()) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api(base, { method: "PATCH", body: JSON.stringify({ name: name.trim() }) });
      setNotice("Workspace name saved.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not rename workspace");
    } finally {
      setBusy(false);
    }
  }

  async function addMember(event: React.FormEvent) {
    event.preventDefault();
    if (!base) return;
    setAddBusy(true);
    setError("");
    try {
      await api(`${base}/members`, {
        method: "POST",
        body: JSON.stringify({ email: addEmail.trim(), role: addRole }),
      });
      setAddOpen(false);
      setAddEmail("");
      setAddRole("member");
      setNotice("Member added.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add member");
    } finally {
      setAddBusy(false);
    }
  }

  async function changeRole(member: Member, role: string) {
    if (!base) return;
    try {
      await api(`${base}/members/${member.user_id}`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      });
      await load();
      setNotice(`${member.name || member.email} is now ${roleLabels[role].toLowerCase()}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change role");
    }
  }

  async function removeMember(member: Member) {
    if (!base || !window.confirm(`Remove ${member.name || member.email} from this workspace?`)) return;
    try {
      await api(`${base}/members/${member.user_id}`, { method: "DELETE" });
      await load();
      setNotice("Member removed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove member");
    }
  }

  async function removeWorkspace() {
    if (!base || !detail || deleteText !== detail.name) return;
    setBusy(true);
    try {
      await api(base, { method: "DELETE" });
      await signOut();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete workspace");
      setBusy(false);
    }
  }

  const counts = detail?.members.reduce<Record<string, number>>((acc, member) => {
    acc[member.role] = (acc[member.role] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="mx-auto max-w-[1000px] space-y-4">
      <PageHeader
        title="Workspace"
        description="Members, roles, agents, and usage for this workspace."
        actions={
          <Button
            size="sm"
            onClick={() => setAddOpen(true)}
            className="h-8 gap-1.5 bg-ink-900 text-[11px] text-white hover:bg-ink-800"
          >
            <UserPlus className="h-3.5 w-3.5" /> Invite member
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

      {loading && !detail ? (
        <Card className="p-8 text-center text-[12px] text-ink-400">Loading workspace…</Card>
      ) : (
        detail && (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <Card className="p-4">
                <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400">Plan</p>
                <p className="mt-1 text-[20px] font-semibold capitalize tracking-[-0.03em]">{detail.plan}</p>
                <p className="mt-1.5 text-[9.5px] text-ink-400">Your role: {roleLabels[detail.role]}</p>
              </Card>
              <Card className="p-4">
                <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400">Members</p>
                <p className="mt-1 text-[20px] font-semibold tracking-[-0.03em]">{detail.members.length}</p>
                <p className="mt-1.5 text-[9.5px] text-ink-400">{counts?.owner ?? 0} owner · {counts?.member ?? 0} member</p>
              </Card>
              <Card className="p-4">
                <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400">Agents</p>
                <p className="mt-1 text-[20px] font-semibold tracking-[-0.03em]">{agents}</p>
                <p className="mt-1.5 text-[9.5px] text-ink-400">{credits} credits used this month</p>
              </Card>
            </div>

            <Card className="p-5">
              <h2 className="text-[12.5px] font-medium">General</h2>
              <p className="mt-0.5 text-[10.5px] text-ink-400">
                The workspace name appears in the sidebar for every member.
              </p>
              <form onSubmit={rename} className="mt-3 flex flex-wrap items-end gap-2">
                <div className="min-w-[220px] flex-1 space-y-1.5">
                  <Label htmlFor="workspace-name" className="text-[11px]">
                    Workspace name
                  </Label>
                  <Input
                    id="workspace-name"
                    maxLength={80}
                    value={name}
                    disabled={!isOwner}
                    onChange={(event) => setName(event.target.value)}
                    className="h-8 text-[12px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[11px]">Slug</Label>
                  <Input readOnly value={detail.slug} className="h-8 w-40 bg-ink-50 text-[11px]" />
                </div>
                <Button
                  type="submit"
                  size="sm"
                  disabled={!isOwner || busy || !name.trim() || name.trim() === detail.name}
                  className="h-8 bg-ink-900 text-[11px] text-white hover:bg-ink-800"
                >
                  {busy ? "Saving…" : "Save"}
                </Button>
              </form>
              {!isOwner && (
                <p className="mt-2 text-[10px] text-ink-400">Only the workspace owner can rename it.</p>
              )}
            </Card>

            <Card className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-ink-200/80 px-4 py-2.5">
                <p className="text-[11.5px] font-medium">Members</p>
                <span className="text-[9.5px] text-ink-400">{detail.members.length} members</span>
              </div>
              <div className="overflow-x-auto">
                <Table className="w-full min-w-[620px] text-left">
                  <TableHeader>
                    <TableRow className="border-b border-ink-200/70 text-[9px] uppercase tracking-[0.1em] text-ink-400">
                      <TableHead className="px-4 py-2 font-medium">User</TableHead>
                      <TableHead className="px-3 py-2 font-medium">Joined</TableHead>
                      <TableHead className="px-3 py-2 font-medium">Role</TableHead>
                      <TableHead className="px-3 py-2" />
                    </TableRow>
                  </TableHeader>
                  <TableBody className="divide-y divide-ink-200/60">
                    {detail.members.map((member) => {
                      const self = member.user_id === user?.id;
                      return (
                        <TableRow key={member.user_id} className="hover:bg-ink-50/50">
                          <TableCell className="px-4 py-2.5">
                            <div className="flex items-center gap-2">
                              <Avatar name={member.name || member.email} />
                              <div className="min-w-0">
                                <p className="truncate text-[11px] font-medium">
                                  {member.name || member.email}
                                  {self && <span className="ml-1 text-[9px] text-ink-400">(you)</span>}
                                </p>
                                <p className="truncate text-[9.5px] text-ink-400">{member.email}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="px-3 py-2.5 text-[10px] text-ink-500">
                            {new Date(member.joined_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="px-3 py-2.5">
                            {isOwner && !self ? (
                              <Select
                                value={member.role}
                                onValueChange={(value) => void changeRole(member, value)}
                              >
                                <SelectTrigger aria-label={`Role for ${member.email}`} className="h-7 w-[150px] text-[10.5px]">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="owner">Owner</SelectItem>
                                  <SelectItem value="member">Member</SelectItem>
                                  <SelectItem value="support">Support associate</SelectItem>
                                  <SelectItem value="viewer">Viewer</SelectItem>
                                </SelectContent>
                              </Select>
                            ) : (
                              <Badge tone={roleTone[member.role] ?? "neutral"}>
                                {roleLabels[member.role] ?? member.role}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="px-3 py-2.5 text-right">
                            {isOwner && !self && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => void removeMember(member)}
                                className="h-auto text-[10px] text-red-600 hover:text-red-700"
                              >
                                Remove
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </Card>

            <div>
              <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-ink-400">
                Roles and permissions
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  ["Owner", "Full access, including billing and team management.", counts?.owner ?? 0],
                  ["Member", "Manage agents and data. Cannot edit billing or members.", counts?.member ?? 0],
                  ["Support associate", "Helpdesk only. Reply, tag, and resolve tickets.", counts?.support ?? 0],
                  ["Viewer", "Read-only access to agents and analytics.", counts?.viewer ?? 0],
                ].map(([role, description, count]) => (
                  <Card key={role as string} className="p-3.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="grid h-6 w-6 place-items-center rounded-full bg-ink-100 text-[9px] font-semibold text-ink-600">
                          {(role as string).charAt(0)}
                        </span>
                        <p className="text-[11px] font-medium">{role}</p>
                      </div>
                      <span className="text-[9px] text-ink-400">{count} member{count === 1 ? "" : "s"}</span>
                    </div>
                    <p className="mt-1.5 text-[9.5px] leading-relaxed text-ink-500">{description}</p>
                  </Card>
                ))}
              </div>
            </div>

            {isOwner && (
              <Card className="border-red-200/70 p-4">
                <p className="text-[11.5px] font-medium text-red-700">Danger zone</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="max-w-[520px] text-[9.5px] leading-relaxed text-ink-500">
                    Deleting the workspace removes every agent, conversation, contact, source, and
                    member. This cannot be undone.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setDeleteText("");
                      setDeleteOpen(true);
                    }}
                    className="h-auto rounded-lg border border-red-200 px-2.5 py-1.5 text-[10px] font-medium text-red-600 hover:bg-red-50"
                  >
                    Delete workspace
                  </Button>
                </div>
              </Card>
            )}
          </>
        )
      )}

      <Dialog open={addOpen} onOpenChange={(open) => !open && setAddOpen(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add a member</DialogTitle>
            <DialogDescription>
              They need an Axiom account with this email first. Invitations by email are not
              connected yet.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={addMember} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="member-email">Email</Label>
              <Input
                id="member-email"
                type="email"
                required
                placeholder="teammate@company.com"
                value={addEmail}
                onChange={(event) => setAddEmail(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="member-role">Role</Label>
              <Select value={addRole} onValueChange={setAddRole}>
                <SelectTrigger id="member-role" aria-label="Member role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">Member</SelectItem>
                  <SelectItem value="support">Support associate</SelectItem>
                  <SelectItem value="viewer">Viewer</SelectItem>
                  <SelectItem value="owner">Owner</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)} disabled={addBusy}>
                Cancel
              </Button>
              <Button type="submit" disabled={addBusy || !addEmail.trim()}>
                {addBusy ? "Adding…" : "Add member"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={(open) => !open && setDeleteOpen(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete “{detail?.name}”</DialogTitle>
            <DialogDescription>
              This permanently deletes the workspace and everything in it. Type the workspace name to
              confirm.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="delete-confirm">Workspace name</Label>
            <Input
              id="delete-confirm"
              value={deleteText}
              onChange={(event) => setDeleteText(event.target.value)}
              placeholder={detail?.name}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void removeWorkspace()}
              disabled={busy || deleteText !== detail?.name}
            >
              {busy ? "Deleting…" : "Delete workspace"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
