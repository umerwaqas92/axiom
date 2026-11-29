"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { Send, Sparkles } from "lucide-react";

import { Card, PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Message = { role: "user" | "assistant"; content: string };

const suggestions = [
  "Audit my agent's configuration for improvements",
  "Review and improve my agent's instructions",
  "What can you help me with?",
  "How are my credits being used this month?",
];

function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={index} className="font-semibold">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={index}>{part}</span>
        )
      )}
    </>
  );
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function BackstagePage() {
  const { workspace, user } = useAuth();
  const { agent } = useParams<{ agent: string }>();
  const base = workspace
    ? `/v1/workspaces/${workspace.id}/agents/${agent}/backstage/messages`
    : "";
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = scroller.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, busy, error]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy || !base) return;
    const history: Message[] = [...messages, { role: "user", content }];
    setMessages(history);
    setDraft("");
    setBusy(true);
    setError("");
    try {
      const result = await api<{ reply: string }>(base, {
        method: "POST",
        body: JSON.stringify({ messages: history.slice(-10) }),
      });
      setMessages([...history, { role: "assistant", content: result.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Backstage could not answer");
    } finally {
      setBusy(false);
    }
  }

  const firstName = (user?.name || user?.email || "there").split(" ")[0];

  return (
    <div className="mx-auto max-w-[900px] space-y-4">
      <PageHeader
        title="Backstage"
        description="Your agent's AI operations center — ask about performance, tests, sources, credits, and what to fix next."
        actions={
          messages.length > 0 ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setMessages([]);
                setError("");
                setDraft("");
              }}
              className="h-8 text-[11px]"
            >
              New chat
            </Button>
          ) : undefined
        }
      />

      <Card className="flex items-start gap-3 p-4">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
          <Sparkles className="h-4 w-4" />
        </span>
        <div>
          <p className="text-[11.5px] font-medium">Meet Backstage</p>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-500">
            Backstage answers with live data from this agent: conversations, feedback, grounded
            answers, sources, tests, credits, actions, and integrations. It can point you to the right
            page, but it won't change settings itself.
          </p>
        </div>
      </Card>

      <Card className="flex min-h-[420px] flex-col overflow-hidden">
        <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
          {messages.length === 0 && !busy ? (
            <div className="grid h-full place-content-center gap-4 py-10 text-center">
              <div>
                <p className="text-[22px] font-semibold tracking-[-0.03em]">
                  {greeting()}, {firstName}
                </p>
                <p className="mt-1 text-[11.5px] text-ink-400">
                  Ask anything about this agent, or tell me what you want to improve.
                </p>
              </div>
              <div className="mx-auto flex max-w-[560px] flex-wrap justify-center gap-1.5">
                {suggestions.map((suggestion) => (
                  <Button
                    key={suggestion}
                    variant="outline"
                    size="sm"
                    onClick={() => void send(suggestion)}
                    className="h-auto rounded-full px-3 py-1.5 text-[10.5px] font-normal text-ink-600"
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((message, index) => {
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
                    {mine ? message.content : <RichText text={message.content} />}
                  </div>
                </div>
              );
            })
          )}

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
            void send(draft);
          }}
          className="flex items-center gap-2 border-t border-ink-200/70 p-3"
        >
          <Input
            aria-label="Ask Backstage"
            placeholder="Ask anything. Or tell me what you want done."
            maxLength={4000}
            value={draft}
            disabled={busy}
            onChange={(event) => setDraft(event.target.value)}
            className="h-9 min-w-0 flex-1 rounded-lg text-[11.5px]"
          />
          <Button
            type="submit"
            size="icon"
            aria-label="Send question"
            disabled={busy || !draft.trim()}
            className="h-9 w-9 shrink-0"
          >
            <Send className="h-3.5 w-3.5" />
          </Button>
        </form>
      </Card>

      <p className="text-[10px] text-ink-400">
        Backstage is read-only. Changes happen on the page it recommends.
      </p>
    </div>
  );
}
