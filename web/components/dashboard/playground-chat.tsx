"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, RotateCcw, Send, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Message = { role: "assistant" | "user"; content: string };

const suggestions = [
  "Where is my order?",
  "What is your return policy?",
  "I need a refund for a damaged item.",
];

export function PlaygroundChat({ agent }: { agent: string }) {
  const { workspace } = useAuth();
  return (
    <AgentChat
      endpoint={
        workspace
          ? `/v1/workspaces/${workspace.id}/agents/${agent}/playground/messages`
          : ""
      }
      title="Test your agent"
    />
  );
}

export function AgentChat({
  endpoint,
  title,
  publicLink = false,
}: {
  endpoint: string;
  title: string;
  publicLink?: boolean;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [conversationID, setConversationID] = useState<string>();
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = scroller.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, busy, error]);

  async function submit(text: string) {
    const content = text.trim();
    if (!endpoint || busy || !content) return;
    const turns: Message[] = [...messages, { role: "user", content }];
    setMessages(turns);
    setDraft("");
    setBusy(true);
    setError("");
    try {
      const result = await api<{ reply: string; conversation_id: string }>(endpoint, {
        method: "POST",
        body: JSON.stringify({
          messages: turns.slice(publicLink ? -5 : -23),
          conversation_id: conversationID,
        }),
      });
      setMessages([...turns, { role: "assistant", content: result.reply }]);
      setConversationID(result.conversation_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send message");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setMessages([]);
    setConversationID(undefined);
    setError("");
    setDraft("");
  }

  return (
    <section className="flex h-[min(78vh,720px)] min-h-[420px] flex-col overflow-hidden rounded-2xl border border-ink-200/80 bg-white shadow-soft">
      <header className="flex items-center justify-between gap-2 border-b border-ink-200/70 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded-lg bg-ink-900 text-white">
            <Sparkles className="h-3 w-3" />
          </span>
          <div>
            <h2 className="text-[12px] font-medium leading-tight">{title}</h2>
            <p className="text-[9.5px] text-ink-400">
              {publicLink ? "Public chat" : "Draft configuration · not live"}
            </p>
          </div>
        </div>
        {messages.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={reset}
            className="h-7 gap-1 px-2 text-[10px] text-ink-500"
          >
            <RotateCcw className="h-3 w-3" /> Clear
          </Button>
        )}
      </header>

      <div
        ref={scroller}
        aria-live="polite"
        className="flex-1 space-y-3 overflow-y-auto bg-[#FCFCFA] p-4"
      >
        {messages.length === 0 && !busy && !error && (
          <div className="grid h-full place-content-center gap-3 text-center">
            <span className="mx-auto grid h-9 w-9 place-items-center rounded-xl border border-ink-200 bg-white text-ink-500">
              <Bot className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[12px] font-medium text-ink-700">Send a test message</p>
              <p className="mt-0.5 text-[10.5px] text-ink-400">
                Reply uses the saved draft instructions and sources.
              </p>
            </div>
            <div className="mx-auto flex max-w-[340px] flex-wrap justify-center gap-1.5">
              {suggestions.map((prompt) => (
                <Button
                  key={prompt}
                  variant="outline"
                  size="sm"
                  onClick={() => void submit(prompt)}
                  className="h-auto rounded-full px-2.5 py-1 text-[10px] font-normal text-ink-600"
                >
                  {prompt}
                </Button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message, index) => {
          const mine = message.role === "user";
          return (
            <div key={index} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-[11.5px] leading-relaxed",
                  mine
                    ? "rounded-br-sm bg-ink-900 text-white"
                    : "rounded-bl-sm border border-ink-200/80 bg-white text-ink-700"
                )}
              >
                {message.content}
              </div>
            </div>
          );
        })}

        {busy && (
          <div className="flex justify-start">
            <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm border border-ink-200/80 bg-white px-3 py-2.5">
              {[0, 150, 300].map((delay) => (
                <span
                  key={delay}
                  className="h-1.5 w-1.5 animate-pulse rounded-full bg-ink-300"
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[10.5px] text-red-700">
            {error}
          </p>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit(draft);
        }}
        className="flex items-center gap-2 border-t border-ink-200/70 p-3"
      >
        <Input
          aria-label="Message"
          placeholder="Message your agent…"
          maxLength={publicLink ? 2000 : 16000}
          disabled={busy}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="h-9 min-w-0 flex-1 rounded-lg text-[11.5px]"
        />
        <Button
          type="submit"
          size="icon"
          aria-label="Send message"
          disabled={busy || !endpoint || !draft.trim()}
          className="h-9 w-9 shrink-0"
        >
          <Send className="h-3.5 w-3.5" />
        </Button>
      </form>
    </section>
  );
}
