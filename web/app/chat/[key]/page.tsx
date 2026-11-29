"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import { AgentChat } from "@/components/dashboard/playground-chat";

type WidgetConfig = {
  title: string;
  welcome_message: string;
  accent_color: string;
  suggestions: string[];
  lead_capture: boolean;
  placeholder: string;
  footer: string;
  show_branding: boolean;
  agent_name?: string;
};

export default function ChatPage() {
  const { key } = useParams<{ key: string }>();
  const [config, setConfig] = useState<WidgetConfig>();
  const [error, setError] = useState("");

  useEffect(() => {
    if (!key) return;
    let active = true;
    fetch(`/api/v1/chat/${encodeURIComponent(key)}/widget`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("This chat link is unavailable.");
        return (await res.json()) as WidgetConfig;
      })
      .then((body) => active && setConfig(body))
      .catch((err) => active && setError(err instanceof Error ? err.message : "Could not load chat"));
    return () => {
      active = false;
    };
  }, [key]);

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-10">
      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}
      {!config && !error && (
        <p className="text-center text-sm text-ink-400">Loading chat…</p>
      )}
      {config && key && (
        <AgentChat
          publicLink
          title={config.title || config.agent_name || "Chat"}
          welcome={config.welcome_message}
          suggestions={config.suggestions}
          accent={config.accent_color}
          leadCapture={config.lead_capture}
          placeholder={config.placeholder}
          footer={config.footer}
          showBranding={config.show_branding}
          streamPath={`/v1/chat/${encodeURIComponent(key)}/stream`}
          feedbackPath={(_, messageID) =>
            `/v1/chat/${encodeURIComponent(key)}/messages/${messageID}/feedback`
          }
          staffPollPath={`/v1/chat/${encodeURIComponent(key)}/staff-messages`}
        />
      )}
    </main>
  );
}
