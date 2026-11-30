"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Mail, MessageSquare, MoreHorizontal, Pencil, Play, Plus, Send, Trash2 } from "lucide-react";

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
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Campaign = {
  id: string;
  name: string;
  channel: "email" | "sms";
  subject: string;
  body: string;
  audience: "all" | "with_email";
  status: "draft" | "scheduled" | "sending" | "sent" | "paused";
  scheduled_at: string | null;
  total: number;
  sent: number;
  pending: number;
  created_at: string;
};
type Draft = {
  id?: string;
  name: string;
  channel: "email" | "sms";
  subject: string;
  body: string;
  audience: "all" | "with_email";
  scheduled: string;
};
type Delivery = {
  id: number;
  name: string;
  email: string;
  status: string;
  error: string;
  sent_at: string | null;
  created_at: string;
};

const statusTone: Record<Campaign["status"], "neutral" | "accent" | "warning" | "success"> = {
  draft: "neutral",
  scheduled: "accent",
  sending: "warning",
  sent: "success",
  paused: "neutral",
};

export default function OutboundPage() {
  const { workspace } = useAuth();
  const { agent } = useParams<{ agent: string }>();
  const base = workspace ? `/v1/workspaces/${workspace.id}/agents/${agent}/outbound` : "";

  const [items, setItems] = useState<Campaign[]>([]);
  const [providerReady, setProviderReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState<Draft>();
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState("");
  const [runsOf, setRunsOf] = useState<Campaign>();
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [runsLoading, setRunsLoading] = useState(false);

  const load = useCallback(async () => {
    if (!base) return;
    setLoading(true);
    try {
      const result = await api<{ campaigns: Campaign[]; provider_ready: boolean }>(base);
      setItems(result.campaigns || []);
      setProviderReady(result.provider_ready);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load campaigns");
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setDraft({
      name: "",
      channel: "email",
      subject: "",
      body: "",
      audience: "with_email",
      scheduled: "",
    });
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
          channel: draft.channel,
          subject: draft.subject,
          body: draft.body,
          audience: draft.audience,
          scheduled_at: draft.scheduled ? new Date(draft.scheduled).toISOString() : null,
        }),
      });
      setDraft(undefined);
      setNotice(draft.id ? "Campaign updated." : "Campaign created.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save campaign");
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: Campaign) {
    if (!window.confirm(`Delete "${item.name}" and its deliveries?`)) return;
    try {
      await api(`${base}/${item.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete campaign");
    }
  }

  async function sendNow(item: Campaign) {
    setSending(item.id);
    setError("");
    setNotice("");
    try {
      const result = await api<{
        queued: number;
        sent: number;
        failed: number;
        pending: number;
        status: string;
        detail: string;
      }>(`${base}/${item.id}/send`, { method: "POST" });
      setNotice(
        `Queued ${result.queued}, sent ${result.sent}, pending ${result.pending}. ${result.detail}`
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the campaign");
    } finally {
      setSending("");
    }
  }

  async function openDeliveries(item: Campaign) {
    setRunsOf(item);
    setDeliveries([]);
    setRunsLoading(true);
    try {
      const result = await api<{ deliveries: Delivery[] }>(`${base}/${item.id}/deliveries`);
      setDeliveries(result.deliveries || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load deliveries");
    } finally {
      setRunsLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1100px] space-y-4">
      <PageHeader
        title="Outbound"
        description="Email and SMS campaigns to this agent's contacts, with a queued delivery log."
        actions={
          <Button
            size="sm"
            onClick={openCreate}
            className="h-8 gap-1.5 bg-ink-900 text-[11px] text-white hover:bg-ink-800"
          >
            <Plus className="h-3.5 w-3.5" /> New campaign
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
          <Send className="h-4 w-4" />
        </span>
        <div>
          <div className="flex items-center gap-2">
            <p className="text-[11.5px] font-medium">Delivery provider</p>
            <Badge tone={providerReady ? "success" : "warning"}>
              {providerReady ? "Connected" : "Not connected"}
            </Badge>
          </div>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-500">
            {providerReady
              ? "Campaigns send through Resend. Delivery attempts and errors are recorded per contact."
              : "Sending builds the audience and queues deliveries, but emails stay pending until RESEND_API_KEY and OUTBOUND_FROM are set. Scheduled campaigns still process on time."}
          </p>
        </div>
      </Card>

      {loading ? (
        <Card className="p-8 text-center text-[12px] text-ink-400">Loading campaigns…</Card>
      ) : items.length === 0 ? (
        <Card className="grid place-items-center gap-3 px-6 py-12 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-ink-50 text-ink-500">
            <Mail className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[13px] font-medium text-ink-700">No campaigns yet</p>
            <p className="mx-auto mt-1 max-w-md text-[11px] leading-relaxed text-ink-400">
              Write an update for your contacts, then send now or schedule it. Deliveries are logged per
              recipient.
            </p>
          </div>
          <Button size="sm" onClick={openCreate} className="gap-1.5">
            <Plus className="h-3.5 w-3.5" /> New campaign
          </Button>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <Card key={item.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="grid h-6 w-6 place-items-center rounded-md bg-ink-50 text-ink-500">
                      {item.channel === "email" ? <Mail className="h-3 w-3" /> : <MessageSquare className="h-3 w-3" />}
                    </span>
                    <p className="text-[12.5px] font-medium">{item.name}</p>
                    <Badge tone={statusTone[item.status]}>{item.status}</Badge>
                    <Badge className="text-[9px]">{item.channel === "email" ? "Email" : "SMS"}</Badge>
                    <Badge className="text-[9px]">
                      {item.audience === "with_email" ? "Contacts with email" : "All contacts"}
                    </Badge>
                  </div>
                  <p className="mt-1 line-clamp-1 text-[10.5px] text-ink-500">
                    {item.subject || "No subject"} — {item.body}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[9.5px] text-ink-400">
                    <span>{item.sent} sent / {item.total} recipients</span>
                    <span>{item.pending} pending</span>
                    <span>
                      {item.scheduled_at
                        ? `Scheduled ${new Date(item.scheduled_at).toLocaleString()}`
                        : "Not scheduled"}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void sendNow(item)}
                    disabled={sending === item.id}
                    className="h-8 gap-1 text-[10.5px]"
                  >
                    <Play className="h-3 w-3" /> {sending === item.id ? "Sending…" : "Send now"}
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label="Campaign actions" className="h-7 w-7">
                        <MoreHorizontal className="h-3.5 w-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem
                        disabled={item.status === "sent" || item.status === "sending"}
                        onClick={() =>
                          setDraft({
                            id: item.id,
                            name: item.name,
                            channel: item.channel,
                            subject: item.subject,
                            body: item.body,
                            audience: item.audience,
                            scheduled: item.scheduled_at
                              ? new Date(item.scheduled_at).toISOString().slice(0, 16)
                              : "",
                          })
                        }
                      >
                        <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => void openDeliveries(item)}>
                        <Send className="mr-2 h-3.5 w-3.5" /> Deliveries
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
            <DialogTitle>{draft?.id ? "Edit campaign" : "New campaign"}</DialogTitle>
            <DialogDescription>
              Deliveries are created from this agent&apos;s contacts. Schedule it or send immediately.
            </DialogDescription>
          </DialogHeader>
          {draft && (
            <form onSubmit={save} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="campaign-name">Name</Label>
                  <Input
                    id="campaign-name"
                    required
                    maxLength={120}
                    placeholder="Autumn check-in"
                    value={draft.name}
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="campaign-channel">Channel</Label>
                  <Select
                    value={draft.channel}
                    onValueChange={(value) => setDraft({ ...draft, channel: value as "email" | "sms" })}
                  >
                    <SelectTrigger id="campaign-channel" aria-label="Campaign channel">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="sms">SMS</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {draft.channel === "email" && (
                <div className="space-y-1.5">
                  <Label htmlFor="campaign-subject">Subject</Label>
                  <Input
                    id="campaign-subject"
                    required
                    maxLength={200}
                    value={draft.subject}
                    onChange={(event) => setDraft({ ...draft, subject: event.target.value })}
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="campaign-body">Message</Label>
                <Textarea
                  id="campaign-body"
                  required
                  rows={5}
                  maxLength={10000}
                  value={draft.body}
                  onChange={(event) => setDraft({ ...draft, body: event.target.value })}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="campaign-audience">Audience</Label>
                  <Select
                    value={draft.audience}
                    onValueChange={(value) => setDraft({ ...draft, audience: value as "all" | "with_email" })}
                  >
                    <SelectTrigger id="campaign-audience" aria-label="Audience">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="with_email">Contacts with email</SelectItem>
                      <SelectItem value="all">All contacts</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="campaign-schedule">Schedule for (optional)</Label>
                  <Input
                    id="campaign-schedule"
                    type="datetime-local"
                    value={draft.scheduled}
                    onChange={(event) => setDraft({ ...draft, scheduled: event.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDraft(undefined)} disabled={busy}>
                  Cancel
                </Button>
                <Button type="submit" disabled={busy || !draft.name.trim() || !draft.body.trim()}>
                  {busy ? "Saving…" : draft.id ? "Save changes" : "Create campaign"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!runsOf} onOpenChange={(open) => !open && setRunsOf(undefined)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Deliveries · {runsOf?.name}</DialogTitle>
            <DialogDescription>One row per contact, with provider status.</DialogDescription>
          </DialogHeader>
          {runsLoading ? (
            <p className="py-6 text-center text-[12px] text-ink-400">Loading deliveries…</p>
          ) : deliveries.length === 0 ? (
            <p className="py-6 text-center text-[12px] text-ink-400">No deliveries yet. Use “Send now”.</p>
          ) : (
            <ul className="max-h-[60vh] space-y-1.5 overflow-y-auto">
              {deliveries.map((delivery) => (
                <li key={delivery.id} className="flex items-center gap-2 rounded-lg border border-ink-100 px-3 py-2">
                  <Badge
                    tone={
                      delivery.status === "sent"
                        ? "success"
                        : delivery.status === "failed"
                        ? "danger"
                        : "warning"
                    }
                  >
                    {delivery.status}
                  </Badge>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-medium">{delivery.name || delivery.email || "Contact"}</p>
                    <p className="truncate text-[9.5px] text-ink-400">{delivery.email || "No email"}</p>
                    {delivery.error && <p className="truncate text-[9px] text-red-600">{delivery.error}</p>}
                  </div>
                  <span className="text-[9px] text-ink-400">
                    {delivery.sent_at ? new Date(delivery.sent_at).toLocaleString() : "—"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
