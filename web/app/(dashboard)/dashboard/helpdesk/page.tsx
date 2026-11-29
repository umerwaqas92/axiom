"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, LifeBuoy, RefreshCw, Search, Send, TriangleAlert } from "lucide-react";

import { Avatar, Badge, Card, PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

type Status = "open" | "resolved" | "escalated";
type Conversation = {
  id: string;
  agent_id: string;
  agent_name: string;
  title: string;
  channel: "playground" | "web";
  status: Status;
  preview: string;
  visitor_name: string;
  visitor_email: string;
  created_at: string;
  updated_at: string;
};
type Message = {
  id: number;
  role: "user" | "assistant" | "staff";
  content: string;
  author_name?: string;
  created_at: string;
};

const statusTone: Record<Status, "accent" | "success" | "warning"> = {
  open: "accent",
  resolved: "success",
  escalated: "warning",
};

export default function HelpdeskPage() {
  const { workspace } = useAuth();
  const [items, setItems] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedID, setSelectedID] = useState("");
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);

  const base = workspace ? `/v1/workspaces/${workspace.id}` : "";
  const canReply = !!workspace && ["owner", "member", "support"].includes(workspace.role);

  const load = useCallback(async () => {
    if (!base) return;
    setLoading(true);
    try {
      const result = await api<{ conversations: Conversation[] }>(`${base}/conversations?status=all`);
      const next = result.conversations || [];
      setItems(next);
      setSelectedID((current) => (next.some((item) => item.id === current) ? current : next[0]?.id || ""));
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the inbox");
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
    void load();
  }, [load]);

  const active = items.find((item) => item.id === selectedID);

  useEffect(() => {
    if (!base || !active) {
      setMessages([]);
      return;
    }
    let mounted = true;
    setMessagesLoading(true);
    api<{ messages: Message[] }>(
      `${base}/agents/${active.agent_id}/conversations/${active.id}/messages`
    )
      .then((result) => mounted && setMessages(result.messages || []))
      .catch((err) => mounted && setError(err instanceof Error ? err.message : "Could not load the transcript"))
      .finally(() => mounted && setMessagesLoading(false));
    return () => {
      mounted = false;
    };
  }, [base, active]);

  const visible = useMemo(
    () =>
      items.filter(
        (item) =>
          (filter === "all" || item.status === filter) &&
          `${item.title} ${item.preview} ${item.agent_name} ${item.visitor_name} ${item.visitor_email}`
            .toLowerCase()
            .includes(query.toLowerCase())
      ),
    [items, filter, query]
  );

  const counts = useMemo(
    () =>
      items.reduce<Record<Status, number>>(
        (acc, item) => {
          acc[item.status] += 1;
          return acc;
        },
        { open: 0, resolved: 0, escalated: 0 }
      ),
    [items]
  );

  async function sendReply(event: React.FormEvent) {
    event.preventDefault();
    if (!active || !reply.trim()) return;
    setSending(true);
    setError("");
    try {
      const saved = await api<Message>(
        `${base}/agents/${active.agent_id}/conversations/${active.id}/messages`,
        { method: "POST", body: JSON.stringify({ content: reply.trim() }) }
      );
      setMessages((current) => [...current, saved]);
      setItems((current) =>
        current.map((item) =>
          item.id === active.id
            ? { ...item, status: "escalated", updated_at: new Date().toISOString() }
            : item
        )
      );
      setReply("");
      setNotice("Reply sent. The conversation is now escalated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the reply");
    } finally {
      setSending(false);
    }
  }

  async function setStatus(status: Status) {
    if (!active) return;
    try {
      await api(`${base}/agents/${active.agent_id}/conversations/${active.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setItems((current) =>
        current.map((item) =>
          item.id === active.id ? { ...item, status, updated_at: new Date().toISOString() } : item
        )
      );
      setNotice(status === "resolved" ? "Marked as resolved." : "Escalated to a human.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the conversation");
    }
  }

  return (
    <div className="mx-auto max-w-[1250px] space-y-3">
      <PageHeader
        title="Helpdesk"
        description="Every conversation across your agents, in one inbox. Escalate, resolve, and review transcripts."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void load()}
            disabled={loading}
            className="h-8 gap-1.5 text-[11px]"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} /> Refresh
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

      <div className="grid gap-2 sm:grid-cols-3">
        {(
          [
            ["Open", counts.open, "accent", LifeBuoy],
            ["Escalated", counts.escalated, "warning", TriangleAlert],
            ["Resolved", counts.resolved, "success", CheckCircle2],
          ] as const
        ).map(([label, value, tone, Icon]) => (
          <Card key={label} className="flex items-center gap-3 p-4">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink-50 text-ink-500">
              <Icon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400">{label}</p>
              <p className="text-[18px] font-semibold leading-tight tracking-[-0.03em]">{value}</p>
            </div>
            <Badge tone={tone} className="ml-auto">
              {label}
            </Badge>
          </Card>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-[360px_1fr]">
        <Card className="flex max-h-[640px] flex-col overflow-hidden">
          <div className="space-y-3 border-b border-ink-200/80 p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
              <Input
                aria-label="Search inbox"
                placeholder="Search conversations"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="h-9 pl-8 text-[12px]"
              />
            </div>
            <Select value={filter} onValueChange={(value) => setFilter(value as "all" | Status)}>
              <SelectTrigger aria-label="Filter by status" className="h-8 text-[11.5px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="escalated">Escalated</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <p className="p-4 text-[12px] text-ink-400">Loading inbox…</p>
            ) : visible.length === 0 ? (
              <p className="p-5 text-[12px] text-ink-400">
                {items.length
                  ? "No conversations match these filters."
                  : "No conversations yet. Chats from the playground and public widget land here."}
              </p>
            ) : (
              visible.map((item) => (
                <Button
                  key={item.id}
                  variant="ghost"
                  onClick={() => setSelectedID(item.id)}
                  className={cn(
                    "block h-auto w-full justify-start rounded-none border-b border-ink-200/60 px-3 py-3 text-left font-normal transition hover:bg-ink-50/60",
                    selectedID === item.id && "bg-brand-soft/30"
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    <Avatar name={item.visitor_name || item.title || "Visitor"} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[11px] font-medium">{item.title}</p>
                        <time className="shrink-0 text-[9px] text-ink-400" dateTime={item.updated_at}>
                          {new Date(item.updated_at).toLocaleDateString()}
                        </time>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[10px] text-ink-500">{item.preview}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge tone={statusTone[item.status]}>{item.status}</Badge>
                        <span className="text-[9px] text-ink-400">{item.agent_name}</span>
                        <span className="text-[9px] capitalize text-ink-400">
                          · {item.channel === "web" ? "Web chat" : "Playground"}
                        </span>
                      </div>
                    </div>
                  </div>
                </Button>
              ))
            )}
          </div>
        </Card>

        <Card className="flex min-h-[520px] flex-col overflow-hidden">
          {!active ? (
            <div className="grid flex-1 place-items-center p-8 text-center text-[12.5px] text-ink-500">
              Select a conversation to view its transcript.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-200/80 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Avatar name={active.visitor_name || active.title || "Visitor"} />
                  <div>
                    <p className="text-[12.5px] font-medium">{active.title}</p>
                    <p className="text-[10px] text-ink-400">
                      {active.agent_name} ·{" "}
                      {active.visitor_name
                        ? `${active.visitor_name}${active.visitor_email ? ` <${active.visitor_email}>` : ""}`
                        : active.channel === "web"
                        ? "Web chat"
                        : "Playground"}{" "}
                      · Started {new Date(active.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Select value={active.status} onValueChange={(value) => void setStatus(value as Status)}>
                    <SelectTrigger aria-label="Conversation status" className="h-8 w-[130px] text-[11px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="escalated">Escalated</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void setStatus("resolved")}
                    disabled={active.status === "resolved"}
                    className="h-8 gap-1 text-[10.5px]"
                  >
                    <CheckCircle2 className="h-3 w-3" /> Resolve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void setStatus("escalated")}
                    disabled={active.status === "escalated"}
                    className="h-8 gap-1 text-[10.5px] text-amber-700"
                  >
                    <TriangleAlert className="h-3 w-3" /> Escalate
                  </Button>
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-[#FCFCFA] p-4" aria-live="polite">
                {messagesLoading ? (
                  <p className="text-[12px] text-ink-400">Loading transcript…</p>
                ) : (
                  messages.map((message) => (
                    <div
                      key={message.id}
                      className={cn("flex", message.role === "user" ? "justify-start" : "justify-end")}
                    >
                      <div
                        className={cn(
                          "max-w-[78%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-[11px] leading-relaxed",
                          message.role === "user"
                            ? "rounded-tl-sm border border-ink-200/70 bg-white text-ink-700"
                            : message.role === "staff"
                            ? "rounded-tr-sm border border-brand/30 bg-brand-soft/60 text-ink-800"
                            : "rounded-tr-sm bg-ink-900 text-white"
                        )}
                      >
                        {message.role === "staff" && (
                          <p className="mb-0.5 text-[8.5px] font-medium opacity-70">
                            {message.author_name || "Support team"}
                          </p>
                        )}
                        <p>{message.content}</p>
                        <time
                          className={cn(
                            "mt-1 block text-[8px] opacity-60",
                            message.role === "assistant" && "text-right"
                          )}
                          dateTime={message.created_at}
                        >
                          {new Date(message.created_at).toLocaleTimeString()}
                        </time>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {canReply ? (
                <form onSubmit={sendReply} className="flex items-end gap-2 border-t border-ink-200/80 p-3">
                  <Textarea
                    aria-label="Reply to conversation"
                    rows={2}
                    maxLength={8000}
                    placeholder={`Reply to ${active.visitor_name || "this visitor"} as a teammate…`}
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    className="min-h-9 flex-1 resize-none text-[11.5px]"
                  />
                  <Button
                    type="submit"
                    disabled={sending || !reply.trim()}
                    className="h-9 shrink-0 gap-1.5 text-[11.5px]"
                  >
                    <Send className="h-3.5 w-3.5" /> {sending ? "Sending…" : "Send"}
                  </Button>
                </form>
              ) : (
                <p className="border-t border-ink-200/80 p-3 text-[10.5px] text-ink-400">
                  Your role can view this inbox but not reply. Ask an owner for the Support associate
                  role.
                </p>
              )}
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
