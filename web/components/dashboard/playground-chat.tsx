"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Bot,
  Check,
  Copy,
  RotateCcw,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";

import {
  Panel,
  PanelContent,
  PanelDescription,
  PanelHeader,
  PanelTitle,
} from "@/components/dashboard/panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { type ChatSource, type ChatWidget, streamChat } from "@/lib/chat";
import { cn } from "@/lib/utils";

type Message = {
  role: "assistant" | "user" | "staff";
  content: string;
  sources?: ChatSource[];
  messageID?: string;
  feedback?: "up" | "down";
  author?: string;
  widgets?: ChatWidget[];
};

type StoredChat = {
  messages: Message[];
  conversationID?: string;
  visitor?: { name: string; email: string };
  staffLast?: number;
  human?: boolean;
};

const defaultSuggestions = [
  "Where is my order?",
  "What is your return policy?",
  "I need a refund for a damaged item.",
];

export function PlaygroundChat({ agent }: { agent: string }) {
  const { workspace } = useAuth();
  const base = workspace ? `/v1/workspaces/${workspace.id}/agents/${agent}` : "";
  return (
    <AgentChat
      title="Test your agent"
      streamPath={base ? `${base}/playground/stream` : ""}
      feedbackPath={(conversationID, messageID) =>
        `${base}/conversations/${conversationID}/messages/${messageID}/feedback`
      }
      submitWidgetPath={(widgetID) => `${base}/widgets/${widgetID}/submit`}
      suggestions={defaultSuggestions}
    />
  );
}

type AgentChatProps = {
  title: string;
  streamPath: string;
  feedbackPath?: (conversationID: string, messageID: string) => string;
  welcome?: string;
  suggestions?: string[];
  accent?: string;
  leadCapture?: boolean;
  placeholder?: string;
  footer?: string;
  showBranding?: boolean;
  publicLink?: boolean;
  staffPollPath?: string;
  submitWidgetPath?: (widgetID: string) => string;
  avatar?: string;
  theme?: "light" | "dark";
  widgetHost?: string;
};

export function AgentChat({
  title,
  streamPath,
  feedbackPath,
  welcome,
  suggestions = defaultSuggestions,
  accent = "#0B0B0E",
  leadCapture = false,
  placeholder = "Message...",
  footer = "",
  showBranding = true,
  publicLink = false,
  staffPollPath,
  submitWidgetPath,
  avatar,
  theme = "light",
  widgetHost,
}: AgentChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [conversationID, setConversationID] = useState<string>();
  const [visitor, setVisitor] = useState<{ name: string; email: string }>();
  const [leadName, setLeadName] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [copied, setCopied] = useState<number>();
  const [sourcesOpen, setSourcesOpen] = useState<ChatSource[]>();
  const [human, setHuman] = useState(false);
  const dark = theme === "dark";
  const widgetHeaders: Record<string, string> = widgetHost ? { "X-Widget-Host": widgetHost } : {};
  const scroller = useRef<HTMLDivElement>(null);
  const staffLast = useRef(0);
  const leadKey = publicLink && streamPath ? `axiom:visitor:${streamPath}` : "";
  const historyKey = publicLink && streamPath ? `axiom:chat:${streamPath}` : "";

  // Restore the visitor's saved widget conversation (messages + thread id).
  useEffect(() => {
    if (!historyKey) return;
    try {
      const raw = window.localStorage.getItem(historyKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as StoredChat;
      const restored = (saved.messages ?? []).filter(
        (message) => message.content.trim() || message.role === "user"
      );
      if (restored.length) setMessages(restored);
      if (saved.conversationID) setConversationID(saved.conversationID);
      if (saved.visitor?.email) setVisitor(saved.visitor);
      if (saved.staffLast) staffLast.current = saved.staffLast;
      if (saved.human) setHuman(true);
    } catch {
      // A corrupt entry is treated as a fresh chat.
    }
  }, [historyKey]);

  // Persist every finished turn so a reload keeps the same conversation.
  useEffect(() => {
    if (!historyKey || busy) return;
    try {
      const payload: StoredChat = {
        messages: messages.filter((message) => message.content.trim() || message.role === "user"),
        conversationID,
        visitor,
        staffLast: staffLast.current,
        human,
      };
      window.localStorage.setItem(historyKey, JSON.stringify(payload));
    } catch {
      // Storage can be unavailable in private modes; the chat still works.
    }
  }, [historyKey, messages, conversationID, visitor, busy, human]);

  // Remember a returning visitor so the lead form does not gate every reload.
  useEffect(() => {
    if (!leadKey) return;
    try {
      const raw = window.localStorage.getItem(leadKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as { name?: string; email?: string };
      if (saved?.email) setVisitor({ name: saved.name ?? "", email: saved.email });
    } catch {
      // Storage can be unavailable in private modes; the form simply shows again.
    }
  }, [leadKey]);

  useEffect(() => {
    const node = scroller.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, busy, error]);

  // Poll for replies a teammate sends from the Helpdesk inbox.
  useEffect(() => {
    if (!staffPollPath || !conversationID) return;
    let stopped = false;
    const tick = async () => {
      try {
        const res = await fetch(
          `/api${staffPollPath}?conversation_id=${conversationID}&after=${staffLast.current}`,
          { credentials: "include", cache: "no-store", headers: widgetHeaders }
        );
        if (!res.ok || stopped) return;
        const data = (await res.json()) as {
          messages?: { id: number; content: string; author: string }[];
          status?: string;
        };
        if (data.status) setHuman(data.status === "escalated");
        const incoming = (data.messages ?? []).filter((item) => item.id > staffLast.current);
        if (incoming.length === 0) return;
        staffLast.current = Math.max(...incoming.map((item) => item.id));
        setMessages((current) => [
          ...current,
          ...incoming.map((item) => ({
            role: "staff" as const,
            content: item.content,
            author: item.author,
          })),
        ]);
      } catch {
        // Polling is best-effort; the chat keeps working offline.
      }
    };
    void tick();
    const timer = window.setInterval(tick, 4000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [staffPollPath, conversationID]);

  const needsLead = publicLink && leadCapture && !visitor;

  async function request(turns: Message[], replaceFrom?: number) {
    if (!streamPath || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    const history: Message[] =
      replaceFrom === undefined ? turns : [...turns.slice(0, replaceFrom)];
    setMessages([...history, { role: "assistant", content: "" }]);
    try {
      const result = await streamChat(
        streamPath,
        {
          messages: history
            .filter((message) => message.content.trim() && message.role !== "staff")
            .slice(publicLink ? -5 : -23)
            .map(({ role, content }) => ({ role, content })),
          conversation_id: conversationID,
          visitor,
          regenerate: replaceFrom !== undefined,
        },
        (text) =>
          setMessages((current) => {
            const copy = [...current];
            const last = copy[copy.length - 1];
            copy[copy.length - 1] = { ...last, content: last.content + text };
            return copy;
          }),
        widgetHeaders
      );
      setConversationID(result.conversationID);
      if (result.paused) {
        setHuman(true);
        setMessages((current) => {
          const copy = [...current];
          const last = copy[copy.length - 1];
          if (last?.role === "assistant" && !last.content) copy.pop();
          return copy;
        });
        setNotice("Message sent to the support team.");
        return;
      }
      setMessages((current) => {
        const copy = [...current];
        const last = copy[copy.length - 1];
        copy[copy.length - 1] = {
          ...last,
          messageID: result.messageID,
          sources: result.sources,
          widgets: result.widgets,
        };
        return copy;
      });
    } catch (err) {
      setMessages(history);
      setError(err instanceof Error ? err.message : "Could not send message");
    } finally {
      setBusy(false);
    }
  }

  function submit(text: string) {
    const content = text.trim();
    if (!content || busy || needsLead) return;
    setDraft("");
    void request([...messages, { role: "user", content }]);
  }

  function regenerate() {
    if (busy || messages.length < 2) return;
    const lastUser = messages.map((message) => message.role).lastIndexOf("user");
    if (lastUser < 0) return;
    void request(messages.slice(0, lastUser + 1), lastUser + 1);
  }

  async function feedback(message: Message, value: "up" | "down") {
    if (!feedbackPath || !conversationID || !message.messageID) return;
    const next = message.feedback === value ? "none" : value;
    try {
      await api(feedbackPath(conversationID, message.messageID), {
        method: "POST",
        headers: widgetHeaders,
        body: JSON.stringify({ feedback: next }),
      });
      setMessages((current) =>
        current.map((item) =>
          item.messageID === message.messageID
            ? { ...item, feedback: next === "none" ? undefined : next }
            : item
        )
      );
      setNotice(next === "none" ? "" : "Thanks for the feedback.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save feedback");
    }
  }

  async function copy(message: Message, index: number) {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(index);
      window.setTimeout(() => setCopied(undefined), 1500);
    } catch {
      setError("Could not copy to the clipboard.");
    }
  }

  function reset() {
    setMessages([]);
    setConversationID(undefined);
    setError("");
    setNotice("");
    setDraft("");
    setHuman(false);
    staffLast.current = 0;
    try {
      if (historyKey) window.localStorage.removeItem(historyKey);
    } catch {
      // Ignore storage failures.
    }
  }

  const empty = messages.length === 0;

  return (
    <section
      className={cn(
        "flex flex-col overflow-hidden",
        publicLink ? "h-full min-h-0" : "h-[min(78vh,720px)] min-h-[440px] rounded-2xl border shadow-soft",
        dark ? "bg-[#0F1115]" : "bg-white",
        !publicLink && (dark ? "border-ink-800" : "border-ink-200/80")
      )}
    >
      <header
        className={cn(
          "flex items-center justify-between gap-2 border-b px-4 py-2.5",
          dark ? "border-white/10" : "border-ink-200/70"
        )}
      >
        <div className="flex items-center gap-2">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatar} alt="" className="h-6 w-6 rounded-lg object-cover" />
          ) : (
            <span
              className="grid h-6 w-6 place-items-center rounded-lg text-white"
              style={{ backgroundColor: accent }}
            >
              <Sparkles className="h-3 w-3" />
            </span>
          )}
          <div>
            <h2 className={cn("text-[12px] font-medium leading-tight", dark && "text-white")}>
              {title}
            </h2>
            <p className={cn("text-[10px]", dark ? "text-white/70" : "text-ink-400")}>
              {publicLink ? "Live agent" : "Draft configuration · not live"}
            </p>
          </div>
        </div>
        {messages.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={reset}
            className={cn(
              "h-7 gap-1 px-2 text-[10px] text-ink-500",
              dark && "text-white/60 hover:bg-white/5 hover:text-white"
            )}
          >
            <RotateCcw className="h-3 w-3" /> Clear
          </Button>
        )}
      </header>

      <div
        ref={scroller}
        aria-live="polite"
        className={cn(
          "flex-1 space-y-3 overflow-y-auto p-4",
          dark ? "bg-[#12141A]" : "bg-[#FCFCFA]"
        )}
      >
        {empty && !busy && !error && (
          <div className="grid h-full place-content-center gap-3 text-center">
            <span
              className={cn(
                "mx-auto grid h-10 w-10 place-items-center rounded-xl border",
                dark
                  ? "border-white/10 bg-[#1C1F26] text-white/60"
                  : "border-ink-200 bg-white text-ink-500"
              )}
            >
              <Bot className="h-4 w-4" />
            </span>
            <div
              className={cn(
                "mx-auto max-w-[360px] rounded-2xl rounded-bl-sm border px-3 py-2 text-[11.5px] leading-relaxed",
                dark
                  ? "border-white/10 bg-[#1C1F26] text-white/85"
                  : "border-ink-200/80 bg-white text-ink-700"
              )}
            >
              {welcome || "Hi! What can I help you with?"}
            </div>
            {!needsLead && (
              <div className="mx-auto flex max-w-[360px] flex-wrap justify-center gap-1.5">
                {suggestions.slice(0, 6).map((prompt) => (
                  <Button
                    key={prompt}
                    variant="outline"
                    size="sm"
                    onClick={() => submit(prompt)}
                    className={cn(
                      "h-auto rounded-full px-2.5 py-1 text-[10px] font-normal",
                      dark
                        ? "border-white/15 bg-transparent text-white/70 hover:bg-white/10 hover:text-white"
                        : "text-ink-600"
                    )}
                  >
                    {prompt}
                  </Button>
                ))}
              </div>
            )}
            {needsLead && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  const next = { name: leadName.trim(), email: leadEmail.trim() };
                  setVisitor(next);
                  try {
                    if (leadKey) window.localStorage.setItem(leadKey, JSON.stringify(next));
                  } catch {
                    // Ignore storage failures; the visitor still applies for this session.
                  }
                }}
                className={cn(
                  "mx-auto w-full max-w-[300px] space-y-2 rounded-xl border p-3 text-left",
                  dark ? "border-white/10 bg-[#1C1F26]" : "border-ink-200 bg-white"
                )}
              >
                <p className={cn("text-[11px] font-medium", dark ? "text-white/80" : "text-ink-700")}>
                  Before we start
                </p>
                <div className="space-y-1">
                  <Label htmlFor="lead-name" className={cn("text-[10px]", dark && "text-white/70")}>
                    Name
                  </Label>
                  <Input
                    id="lead-name"
                    required
                    value={leadName}
                    onChange={(event) => setLeadName(event.target.value)}
                    className={cn(
                      "h-8 text-[11px]",
                      dark && "border-white/10 bg-white/5 text-white placeholder:text-white/40"
                    )}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="lead-email" className={cn("text-[10px]", dark && "text-white/70")}>
                    Email
                  </Label>
                  <Input
                    id="lead-email"
                    type="email"
                    required
                    value={leadEmail}
                    onChange={(event) => setLeadEmail(event.target.value)}
                    className={cn(
                      "h-8 text-[11px]",
                      dark && "border-white/10 bg-white/5 text-white placeholder:text-white/40"
                    )}
                  />
                </div>
                <Button
                  type="submit"
                  size="sm"
                  className="h-8 w-full text-[11px] text-white"
                  style={{ backgroundColor: accent }}
                >
                  Start chat
                </Button>
              </form>
            )}
          </div>
        )}

        {messages.map((message, index) => {
          const mine = message.role === "user";
          const staff = message.role === "staff";
          const streaming = !mine && !staff && busy && index === messages.length - 1;
          return (
            <div key={index} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[85%]", mine ? "items-end" : "items-start")}>
                {staff && (
                  <p className="mb-0.5 text-right text-[9px] font-medium text-ink-400">
                    {message.author || "Support team"}
                  </p>
                )}
                <div
                  className={cn(
                    "whitespace-pre-wrap rounded-2xl px-3 py-2 text-[11.5px] leading-relaxed",
                    mine
                      ? "rounded-br-sm text-white"
                      : staff
                      ? dark
                        ? "rounded-br-sm border border-brand/40 bg-brand/15 text-white/85"
                        : "rounded-br-sm border border-brand/30 bg-brand-soft/50 text-ink-800"
                      : dark
                      ? "rounded-bl-sm border border-white/10 bg-[#1C1F26] text-white/85"
                      : "rounded-bl-sm border border-ink-200/80 bg-white text-ink-700"
                  )}
                  style={mine ? { backgroundColor: accent } : undefined}
                >
                  {message.content ||
                    (streaming && (
                      <span className="flex items-center gap-1 py-1">
                        {[0, 150, 300].map((delay) => (
                          <span
                            key={delay}
                            className="h-1.5 w-1.5 animate-pulse rounded-full bg-ink-300"
                            style={{ animationDelay: `${delay}ms` }}
                          />
                        ))}
                      </span>
                    ))}
                </div>

                {!mine && !staff && message.content && (
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    {message.sources && message.sources.length > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSourcesOpen(message.sources)}
                        className={cn(
                          "h-6 gap-1 rounded-full px-2 text-[9.5px]",
                          dark
                            ? "border-white/15 bg-transparent text-white/60 hover:bg-white/10 hover:text-white"
                            : "text-ink-500"
                        )}
                      >
                        <BookOpen className="h-2.5 w-2.5" /> {message.sources.length} source
                        {message.sources.length === 1 ? "" : "s"}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Copy reply"
                      onClick={() => void copy(message, index)}
                      className={cn(
                        "h-6 w-6",
                        dark
                          ? "text-white/60 hover:bg-white/5 hover:text-white"
                          : "text-ink-400 hover:text-ink-700"
                      )}
                    >
                      {copied === index ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </Button>
                    {index === messages.length - 1 && !busy && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Regenerate reply"
                        onClick={regenerate}
                        className={cn(
                        "h-6 w-6",
                        dark
                          ? "text-white/60 hover:bg-white/5 hover:text-white"
                          : "text-ink-400 hover:text-ink-700"
                      )}
                      >
                        <RotateCcw className="h-3 w-3" />
                      </Button>
                    )}
                    {feedbackPath && message.messageID && (
                      <>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Good reply"
                          onClick={() => void feedback(message, "up")}
                          className={cn(
                            "h-6 w-6",
                            dark ? "hover:bg-white/5 hover:text-white" : "hover:text-ink-700",
                            message.feedback === "up"
                              ? "text-emerald-600"
                              : dark
                              ? "text-white/60"
                              : "text-ink-400"
                          )}
                        >
                          <ThumbsUp className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Bad reply"
                          onClick={() => void feedback(message, "down")}
                          className={cn(
                            "h-6 w-6",
                            dark ? "hover:bg-white/5 hover:text-white" : "hover:text-ink-700",
                            message.feedback === "down"
                              ? "text-red-600"
                              : dark
                              ? "text-white/60"
                              : "text-ink-400"
                          )}
                        >
                          <ThumbsDown className="h-3 w-3" />
                        </Button>
                      </>
                    )}
                  </div>
                )}

                {!mine &&
                  message.widgets?.map((widget) => (
                    <ChatWidgetCard
                      key={widget.id}
                      widget={widget}
                      dark={dark}
                      disabled={!submitWidgetPath}
                      onSubmit={async (values) => {
                        if (!submitWidgetPath) return;
                        await api(submitWidgetPath(widget.id), {
                          method: "POST",
                          headers: widgetHeaders,
                          body: JSON.stringify({ values, conversation_id: conversationID }),
                        });
                      }}
                    />
                  ))}
              </div>
            </div>
          );
        })}

        {notice && (
          <p className={cn("text-center text-[9.5px]", dark ? "text-white/60" : "text-ink-400")}>
            {notice}
          </p>
        )}

        {error && (
          <p
            role="alert"
            className={cn(
              "rounded-lg border px-3 py-2 text-[10.5px]",
              dark
                ? "border-red-500/30 bg-red-500/10 text-red-300"
                : "border-red-200 bg-red-50 text-red-700"
            )}
          >
            {error}
          </p>
        )}
      </div>

      {human && (
        <div
          className={cn(
            "flex flex-wrap items-center justify-center gap-2 border-t px-3 py-2 text-center text-[10px]",
            dark
              ? "border-white/10 bg-white/5 text-white/70"
              : "border-ink-200/70 bg-ink-50 text-ink-600"
          )}
        >
          <span>A teammate has joined this chat. The assistant is paused — your messages go to the support team.</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={reset}
            className={cn(
              "h-6 px-2 text-[9.5px]",
              dark
                ? "border-white/15 bg-transparent text-white/80 hover:bg-white/10 hover:text-white"
                : "border-ink-200 text-ink-600"
            )}
          >
            New chat
          </Button>
        </div>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit(draft);
        }}
        className={cn(
          "flex items-center gap-2 border-t p-3",
          dark ? "border-white/10" : "border-ink-200/70"
        )}
      >
        <Input
          aria-label="Message"
          placeholder={
            needsLead ? "Enter your details to start" : human ? "Message the support team…" : placeholder
          }
          maxLength={publicLink ? 2000 : 16000}
          disabled={busy || needsLead}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className={cn(
            "h-9 min-w-0 flex-1 rounded-lg text-[11.5px]",
            dark &&
              "border-white/10 bg-white/5 text-white placeholder:text-white/40 disabled:opacity-100"
          )}
        />
        <Button
          type="submit"
          size="icon"
          aria-label="Send message"
          disabled={busy || needsLead || !streamPath || !draft.trim()}
          className="h-9 w-9 shrink-0 text-white"
          style={{ backgroundColor: accent }}
        >
          <Send className="h-3.5 w-3.5" />
        </Button>
      </form>

      {publicLink && (footer || showBranding) && (
        <div className="space-y-0.5 pb-2 text-center">
          {footer && (
            <p className={cn("text-[10px]", dark ? "text-white/60" : "text-ink-400")}>{footer}</p>
          )}
          {showBranding && (
            <p className={cn("text-[10px]", dark ? "text-white/60" : "text-ink-400")}>
              Powered by Axiom
            </p>
          )}
        </div>
      )}

      <Panel open={!!sourcesOpen} onOpenChange={(open) => !open && setSourcesOpen(undefined)}>
        <PanelContent className="sm:max-w-lg">
          <PanelHeader>
            <PanelTitle>Sources used</PanelTitle>
            <PanelDescription>
              Retrieved from this agent&apos;s vectorized data sources.
            </PanelDescription>
          </PanelHeader>
          <ul className="max-h-[55vh] space-y-2 overflow-y-auto">
            {sourcesOpen?.map((source, index) => (
              <li key={`${source.name}-${index}`} className="rounded-lg border border-ink-200 p-3">
                <p className="text-[11.5px] font-medium text-ink-800">
                  {source.url ? (
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-brand-dark hover:underline"
                    >
                      {source.name}
                    </a>
                  ) : (
                    source.name
                  )}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-[10.5px] leading-relaxed text-ink-500">
                  {source.snippet}
                </p>
              </li>
            ))}
          </ul>
        </PanelContent>
      </Panel>
    </section>
  );
}

function ChatWidgetCard({
  widget,
  dark,
  disabled,
  onSubmit,
}: {
  widget: ChatWidget;
  dark: boolean;
  disabled: boolean;
  onSubmit: (values: Record<string, string>) => Promise<void>;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const form = widget.kind === "form";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSubmit(values);
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit the form");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={cn(
        "mt-1.5 w-full max-w-[320px] rounded-xl border p-3",
        dark ? "border-white/10 bg-[#1C1F26]" : "border-ink-200 bg-white"
      )}
    >
      <p className={cn("text-[11.5px] font-medium", dark && "text-white")}>{widget.title}</p>
      {widget.body && (
        <p className={cn("mt-1 whitespace-pre-wrap text-[10.5px] leading-relaxed", dark ? "text-white/60" : "text-ink-500")}>
          {widget.body}
        </p>
      )}
      {form ? (
        submitted ? (
          <p className="mt-2 text-[10.5px] font-medium text-emerald-600">Thanks — submitted.</p>
        ) : (
          <form onSubmit={submit} className="mt-2 space-y-2">
            {widget.fields.map((field) => (
              <div key={field.name} className="space-y-1">
                <Label htmlFor={`widget-${widget.id}-${field.name}`} className={cn("text-[9.5px]", dark && "text-white/70")}>
                  {field.label}
                </Label>
                <Input
                  id={`widget-${widget.id}-${field.name}`}
                  type={field.type || "text"}
                  required={field.required}
                  value={values[field.name] ?? ""}
                  onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}
                  className={cn("h-8 text-[11px]", dark && "border-white/10 bg-white/5 text-white")}
                />
              </div>
            ))}
            <Button type="submit" size="sm" disabled={busy || disabled} className="h-8 w-full text-[11px]">
              {busy ? "Submitting…" : widget.button_label || "Submit"}
            </Button>
            {error && <p className="text-[9.5px] text-red-600">{error}</p>}
          </form>
        )
      ) : (
        <>
          {widget.url ? (
            <Button asChild size="sm" className="mt-2 h-8 w-full text-[11px]">
              <a href={widget.url} target="_blank" rel="noreferrer">
                {widget.button_label || "Open"}
              </a>
            </Button>
          ) : (
            <p className={cn("mt-2 text-[9.5px]", dark ? "text-white/40" : "text-ink-400")}>
              {widget.button_label}
            </p>
          )}
        </>
      )}
    </div>
  );
}
