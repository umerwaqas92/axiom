"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { FilterIcon, SearchIcon } from "@/components/dashboard/icons";
import { UserRoundCheck, Send } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Avatar, Badge, Card, cn } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Status = "open" | "resolved" | "escalated";
type Conversation = {
  id: string;
  title: string;
  channel: "playground" | "web";
  status: Status;
  preview: string;
  created_at: string;
  updated_at: string;
  visitor_name?: string;
  visitor_email?: string;
};
type Message = {
  id: number;
  role: "user" | "assistant" | "staff";
  content: string;
  created_at: string;
  feedback?: string;
  author_name?: string;
};
const statusLabels: Record<Status, string> = { open: "Open", resolved: "Resolved", escalated: "Escalated" };
const statusTone: Record<Status, "accent" | "success" | "warning"> = {
  open: "accent",
  resolved: "success",
  escalated: "warning",
};

export default function ConversationsPage() {
  const { workspace } = useAuth();
  const { agent } = useParams<{ agent: string }>();
  const base = workspace ? `/v1/workspaces/${workspace.id}/agents/${agent}/conversations` : "";
  const [items, setItems] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedID, setSelectedID] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | Status>("all");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    if (!base) return;
    setLoading(true);
    try {
      const result = await api<{ conversations: Conversation[] }>(base);
      const next = result.conversations || [];
      setItems(next);
      setSelectedID((current) => (next.some((item) => item.id === current) ? current : next[0]?.id || ""));
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load conversations");
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
    void load();
  }, [load]);

  // Load the transcript and poll it so visitor messages arrive while you watch.
  useEffect(() => {
    if (!base || !selectedID) {
      setMessages([]);
      return;
    }
    let mounted = true;
    const fetchMessages = async (silent: boolean) => {
      if (!silent) setMessagesLoading(true);
      try {
        const result = await api<{ messages: Message[] }>(`${base}/${selectedID}/messages`);
        if (mounted) setMessages(result.messages || []);
      } catch (err) {
        if (mounted && !silent) {
          setError(err instanceof Error ? err.message : "Could not load transcript");
        }
      } finally {
        if (mounted && !silent) setMessagesLoading(false);
      }
    };
    void fetchMessages(false);
    const timer = window.setInterval(() => void fetchMessages(true), 5000);
    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, [base, selectedID]);

  const visible = useMemo(
    () =>
      items.filter(
        (item) =>
          (statusFilter === "all" || item.status === statusFilter) &&
          `${item.title} ${item.preview} ${item.channel} ${item.status}`
            .toLowerCase()
            .includes(query.toLowerCase())
      ),
    [items, query, statusFilter]
  );
  const active = items.find((item) => item.id === selectedID);

  function markEscalated(id: string) {
    setItems((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, status: "escalated", updated_at: new Date().toISOString() } : item
      )
    );
  }

  async function updateStatus(status: Status) {
    if (!active) return;
    try {
      await api(`${base}/${active.id}`, { method: "PATCH", body: JSON.stringify({ status }) });
      setItems((previous) =>
        previous.map((item) =>
          item.id === active.id ? { ...item, status, updated_at: new Date().toISOString() } : item
        )
      );
      setError("");
      setNotice(status === "escalated" ? "Takeover active. The assistant is paused." : "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update conversation");
    }
  }

  async function takeOver() {
    if (!active) return;
    setNotice("");
    await updateStatus("escalated");
  }

  async function sendReply(event: React.FormEvent) {
    event.preventDefault();
    if (!active || !reply.trim() || sending) return;
    setSending(true);
    setError("");
    setNotice("");
    try {
      const saved = await api<Message>(`${base}/${active.id}/messages`, {
        method: "POST",
        body: JSON.stringify({ content: reply.trim() }),
      });
      setMessages((current) => [...current, saved]);
      markEscalated(active.id);
      setReply("");
      setNotice("Reply sent. It appears in the visitor's widget and the assistant is paused.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the reply");
    } finally {
      setSending(false);
    }
  }

  async function removeActive() {
    if (!active || !window.confirm(`Delete this conversation and its transcript?`)) return;
    try {
      await api(`${base}/${active.id}`, { method: "DELETE" });
      const remaining = items.filter((item) => item.id !== active.id);
      setItems(remaining);
      setSelectedID(remaining[0]?.id || "");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete conversation");
    }
  }

  return (
    <div className="mx-auto max-w-[1250px] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.03em]">Conversations</h1>
          <p className="text-[10.5px] text-ink-400">
            Saved chats from this agent’s playground and web channel. Reply as a human or take over to pause
            the assistant.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex h-auto items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-2 text-xs"
        >
          <FilterIcon className="h-3 w-3" /> Refresh
        </Button>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}

      <div className="grid gap-3 lg:grid-cols-[330px_1fr]">
        <Card className="overflow-hidden">
          <div className="space-y-3 border-b border-ink-200/80 p-3">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium">Inbox</p>
              <Badge>{items.length}</Badge>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5">
              <SearchIcon className="h-3.5 w-3.5 text-ink-400" />
              <Input
                aria-label="Search conversations"
                placeholder="Search conversations"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="h-auto border-0 bg-transparent p-0 text-xs shadow-none focus-visible:ring-0"
              />
            </div>
            <div className="flex gap-1">
              {(["all", "open", "resolved", "escalated"] as const).map((filter) => (
                <Button
                  key={filter}
                  variant={statusFilter === filter ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setStatusFilter(filter)}
                  className={cn(
                    "h-auto rounded-md px-2 py-1 text-[10px]",
                    statusFilter === filter && "bg-ink-100 text-ink-800"
                  )}
                >
                  {filter === "all" ? "All" : statusLabels[filter]}
                </Button>
              ))}
            </div>
          </div>
          <div className="max-h-[660px] overflow-y-auto">
            {loading ? (
              <p className="p-4 text-sm text-ink-500">Loading conversations…</p>
            ) : visible.length === 0 ? (
              <p className="p-5 text-sm text-ink-500">
                {items.length
                  ? "No conversations match these filters."
                  : "No conversations yet. Messages sent through the playground or enabled chat link will appear here."}
              </p>
            ) : (
              visible.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  variant="ghost"
                  onClick={() => setSelectedID(item.id)}
                  className={cn(
                    "block h-auto w-full justify-start rounded-none border-b border-ink-200/60 px-3 py-3 text-left transition hover:bg-ink-50/60",
                    selectedID === item.id && "bg-brand-soft/30"
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    <Avatar name={item.title || "Visitor"} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[11px] font-medium">{item.title}</p>
                        <time className="shrink-0 text-[9px] text-ink-400" dateTime={item.updated_at}>
                          {new Date(item.updated_at).toLocaleDateString()}
                        </time>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[10px] text-ink-500">{item.preview}</p>
                      <div className="mt-2 flex items-center gap-1.5">
                        <Badge tone={statusTone[item.status]}>{statusLabels[item.status]}</Badge>
                        <span className="text-[9px] capitalize text-ink-400">
                          {item.channel === "web" ? "Web chat" : "Playground"}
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
            <div className="grid flex-1 place-items-center p-8 text-center text-sm text-ink-500">
              Select a conversation to view its transcript.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-200/80 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Avatar name={active.title || "Visitor"} />
                  <div>
                    <p className="text-sm font-medium">{active.title}</p>
                    <p className="text-[10px] capitalize text-ink-400">
                      {active.channel === "web" ? "Web chat" : "Playground"}
                      {active.visitor_name ? ` · ${active.visitor_name}` : ""}
                      {active.visitor_email ? ` <${active.visitor_email}>` : ""} · Started{" "}
                      {new Date(active.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={statusTone[active.status]}>{statusLabels[active.status]}</Badge>
                  <Select value={active.status} onValueChange={(value) => void updateStatus(value as Status)}>
                    <SelectTrigger aria-label="Conversation status" className="h-8 w-36 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="escalated">Escalated</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void takeOver()}
                    disabled={active.status === "escalated"}
                    className="h-auto gap-1.5 px-2.5 py-1.5 text-xs"
                  >
                    <UserRoundCheck className="h-3.5 w-3.5" />
                    {active.status === "escalated" ? "Human takeover" : "Take over"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void removeActive()}
                    className="h-auto border-red-200 px-2.5 py-1.5 text-xs text-red-700"
                  >
                    Delete
                  </Button>
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-[#FCFCFA] p-4" aria-live="polite">
                {messagesLoading ? (
                  <p className="text-sm text-ink-500">Loading transcript…</p>
                ) : messages.length === 0 ? (
                  <p className="text-sm text-ink-500">No messages yet.</p>
                ) : (
                  messages.map((message) => {
                    const visitor = message.role === "user";
                    const staff = message.role === "staff";
                    return (
                      <div key={message.id} className={cn("flex", visitor ? "justify-start" : "justify-end")}>
                        <div className={cn("max-w-[78%]", visitor ? "items-start" : "items-end")}>
                          {staff && (
                            <p className="mb-0.5 text-right text-[9px] font-medium text-brand">
                              {message.author_name || "Support team"} · human
                            </p>
                          )}
                          <div
                            className={cn(
                              "whitespace-pre-wrap rounded-2xl px-3 py-2 text-[11px] leading-relaxed",
                              visitor
                                ? "rounded-tl-sm border border-ink-200/70 bg-white text-ink-700"
                                : staff
                                ? "rounded-tr-sm bg-brand text-white"
                                : "rounded-tr-sm bg-ink-900 text-white"
                            )}
                          >
                            <p>{message.content}</p>
                            <time
                              className={cn("mt-1 block text-[8px] opacity-60", !visitor && "text-right")}
                              dateTime={message.created_at}
                            >
                              {new Date(message.created_at).toLocaleTimeString()}
                              {message.feedback ? ` · ${message.feedback === "up" ? "👍" : "👎"}` : ""}
                            </time>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="border-t border-ink-200/80 p-3">
                {active.status === "escalated" && (
                  <p className="mb-2 rounded-lg bg-brand-soft/50 px-2.5 py-1.5 text-[10px] text-ink-600">
                    Human takeover is active — the AI assistant is paused. Visitor messages arrive here every
                    few seconds.
                  </p>
                )}
                <form onSubmit={sendReply} className="flex items-end gap-2">
                  <Textarea
                    aria-label="Reply to visitor"
                    rows={2}
                    maxLength={8000}
                    placeholder={`Reply to ${active.visitor_name || "this visitor"} as a teammate…`}
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    className="min-h-[38px] flex-1 resize-none text-xs"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={sending || !reply.trim()}
                    className="h-9 gap-1.5"
                  >
                    <Send className="h-3.5 w-3.5" /> {sending ? "Sending…" : "Send"}
                  </Button>
                </form>
                <p className="mt-1.5 text-[9.5px] text-ink-400">
                  Replies appear in the visitor’s widget in real time and pause the AI assistant.
                </p>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
