"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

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
import { useAgents } from "@/lib/agents";

export const AGENT_ROLES = ["Customer support", "Lead qualification", "Product guidance"];

/**
 * The one create-agent dialog. Used by the sidebar and the Agents page so the
 * flow (create draft → open the setup guide) lives in a single place.
 */
export function AgentDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { create } = useAgents();

  const [name, setName] = useState("Support agent");
  const [role, setRole] = useState(AGENT_ROLES[0]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  function reset() {
    setName("Support agent");
    setRole(AGENT_ROLES[0]);
    setCreating(false);
    setError("");
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (creating || !name.trim()) return;
    setError("");
    setCreating(true);
    try {
      const agent = await create({ name: name.trim(), role });
      onOpenChange(false);
      reset();
      router.push(`/onboarding?name=${encodeURIComponent(agent.name)}&agent=${agent.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the agent");
      setCreating(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) reset();
      }}
    >
      <DialogContent className="max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Create an agent</DialogTitle>
          <DialogDescription>
            It starts as a draft. The setup guide follows.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="agent-name">Name</Label>
            <Input
              id="agent-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={80}
              placeholder="Support agent"
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="agent-role">Role</Label>
            <Select value={role} onValueChange={setRole}>
              <SelectTrigger id="agent-role" aria-label="Role">
                <SelectValue placeholder="Pick a role" />
              </SelectTrigger>
              <SelectContent>
                {AGENT_ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {error && (
            <p className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-[11px] text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={creating || !name.trim()}>
              {creating ? "Creating…" : "Create & continue"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
