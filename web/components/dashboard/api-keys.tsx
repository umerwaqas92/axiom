"use client";

import { useState } from "react";
import { Check, Plus, X } from "lucide-react";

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

type Key = {
  id: string;
  name: string;
  prefix: string;
  created: string;
  lastUsed: string;
  scope: string;
};

const SCOPES = ["Full access", "Read only", "Conversations only"];

const initialKeys: Key[] = [
  {
    id: "k1",
    name: "Production server",
    prefix: "axm_live_7f2a",
    created: "Jun 2, 2026",
    lastUsed: "2m ago",
    scope: "Full access",
  },
];

export function ApiKeys() {
  const [keys, setKeys] = useState<Key[]>(initialKeys);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [scope, setScope] = useState(SCOPES[0]);
  const [createdKey, setCreatedKey] = useState("");
  const [copied, setCopied] = useState(false);
  const [revoked, setRevoked] = useState<string[]>([]);

  function create() {
    if (!name.trim()) return;
    const suffix = Math.random().toString(36).slice(2, 8);
    const full = `axm_live_${suffix}${Math.random().toString(36).slice(2, 18)}`;
    setKeys((k) => [
      {
        id: `k${Date.now()}`,
        name: name.trim(),
        prefix: full.slice(0, 14),
        created: "Just now",
        lastUsed: "Never",
        scope,
      },
      ...k,
    ]);
    setCreatedKey(full);
    setOpen(false);
    setName("");
    setScope(SCOPES[0]);
  }

  function copy() {
    if (!createdKey) return;
    navigator.clipboard?.writeText(createdKey);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="mx-auto max-w-[900px] space-y-4">
      <PageHeader
        title="API keys"
        description="Server-to-server access to agents, conversations, and sources."
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="size-3.5" /> Create API key
          </Button>
        }
      />

      {createdKey && (
        <Card className="border-emerald-200 bg-emerald-50/40 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-800">
                <Check className="size-3.5" /> API key created
              </p>
              <p className="mt-0.5 text-[10px] text-emerald-900/60">
                Copy it now. For security, it won&apos;t be shown again.
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCreatedKey("")}
              aria-label="Dismiss"
              className="h-6 w-6 text-emerald-700/50 hover:bg-transparent hover:text-emerald-800"
            >
              <X className="size-4" />
            </Button>
          </div>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <code className="flex-1 overflow-x-auto rounded-lg border border-emerald-200 bg-white px-3 py-2 font-mono text-[10px] text-ink-700">
              {createdKey}
            </code>
            <Button size="sm" onClick={copy} className="shrink-0 text-[10px]">
              {copied ? "Copied" : "Copy key"}
            </Button>
          </div>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-ink-200/80 px-4 py-2.5">
          <p className="text-[11.5px] font-medium">Workspace keys</p>
          <span className="text-[9.5px] text-ink-400">{keys.length} active</span>
        </div>
        <Table className="min-w-[640px]">
          <TableHeader>
            <TableRow className="border-ink-200/70 hover:bg-transparent">
              <TableHead className="h-8 px-4 text-[9px] uppercase tracking-[0.1em] text-ink-400">
                Name
              </TableHead>
              <TableHead className="h-8 px-3 text-[9px] uppercase tracking-[0.1em] text-ink-400">
                Key
              </TableHead>
              <TableHead className="h-8 px-3 text-[9px] uppercase tracking-[0.1em] text-ink-400">
                Scope
              </TableHead>
              <TableHead className="h-8 px-3 text-[9px] uppercase tracking-[0.1em] text-ink-400">
                Created
              </TableHead>
              <TableHead className="h-8 px-3 text-[9px] uppercase tracking-[0.1em] text-ink-400">
                Last used
              </TableHead>
              <TableHead className="h-8 px-3" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {keys.map((k) => (
              <TableRow key={k.id} className="border-ink-200/60">
                <TableCell className="px-4 py-2.5 text-[10.5px] font-medium">{k.name}</TableCell>
                <TableCell className="px-3 py-2.5 font-mono text-[9.5px] text-ink-500">
                  {k.prefix}••••
                </TableCell>
                <TableCell className="px-3 py-2.5">
                  <Badge tone={k.scope === "Full access" ? "accent" : "neutral"}>{k.scope}</Badge>
                </TableCell>
                <TableCell className="px-3 py-2.5 text-[10px] text-ink-400">{k.created}</TableCell>
                <TableCell className="px-3 py-2.5 text-[10px] text-ink-400">{k.lastUsed}</TableCell>
                <TableCell className="px-3 py-2.5 text-right">
                  <Button
                    variant="link"
                    size="sm"
                    onClick={() => setRevoked((r) => [...r, k.id])}
                    disabled={revoked.includes(k.id)}
                    className="h-auto p-0 text-[9.5px] text-red-600 hover:text-red-700 disabled:text-ink-300"
                  >
                    {revoked.includes(k.id) ? "Revoked" : "Revoke"}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {keys.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="px-4 py-8 text-center text-[10.5px] text-ink-400">
                  No API keys yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11.5px] font-medium">CLI sessions</p>
            <p className="text-[9.5px] text-ink-400">
              Devices paired with the Axiom CLI. Revoking signs the device out.
            </p>
          </div>
          <Button variant="outline" size="sm" className="px-2.5 text-[9.5px] text-ink-600">
            Pair device
          </Button>
        </div>
        <div className="mt-3 flex items-center justify-between rounded-xl border border-ink-200 bg-[#FCFCFA] p-3">
          <div>
            <p className="text-[10.5px] font-medium">umer-macbook</p>
            <p className="text-[9px] text-ink-400">macOS · paired 3 days ago · last active 2h ago</p>
          </div>
          <Button
            variant="link"
            size="sm"
            className="h-auto p-0 text-[9.5px] text-red-600 hover:text-red-700"
          >
            Revoke
          </Button>
        </div>
      </Card>

      <Card className="bg-[#FCFCFA] p-4">
        <p className="text-[10.5px] font-medium">Use a key</p>
        <pre className="mt-2 overflow-x-auto rounded-lg border border-ink-200 bg-white p-3 font-mono text-[9.5px] leading-relaxed text-ink-600">
{`curl https://api.axiom.co/v1/agents \\
  -H "Authorization: Bearer axm_live_..."`}
        </pre>
        <p className="mt-2 text-[9px] leading-relaxed text-ink-400">
          Keep keys on the server. Never commit them or ship them to the browser.
        </p>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Create API key</DialogTitle>
            <DialogDescription>Name it for the service that will use it.</DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="key-name">Name</Label>
              <Input
                id="key-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Production server"
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="key-scope">Scope</Label>
              <Select value={scope} onValueChange={setScope}>
                <SelectTrigger id="key-scope" aria-label="Scope">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SCOPES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={create} disabled={!name.trim()}>
              Create key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
