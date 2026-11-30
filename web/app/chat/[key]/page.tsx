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
  avatar: string;
  theme: "light" | "dark";
  bubble_position: "left" | "right";
  auto_open: number;
  agent_name?: string;
};

function widgetHost() {
  try {
    const ancestors = window.location.ancestorOrigins;
    if (ancestors && ancestors.length > 0) return new URL(ancestors[0]).host;
    if (document.referrer) return new URL(document.referrer).host;
  } catch {
    // fall back to this page's own host
  }
  return window.location.host;
}

export default function ChatPage() {
  const { key } = useParams<{ key: string }>();
  const [config, setConfig] = useState<WidgetConfig>();
  const [error, setError] = useState("");
  const [host, setHost] = useState("");

  useEffect(() => {
    if (!key) return;
    let active = true;
    const currentHost = widgetHost();
    setHost(currentHost);
    fetch(`/api/v1/chat/${encodeURIComponent(key)}/widget`, {
      cache: "no-store",
      headers: { "X-Widget-Host": currentHost },
    })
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

  const dark = config?.theme === "dark";

  return (
    <main
      className={
        config
          ? `flex h-screen w-full flex-col overflow-hidden ${dark ? "bg-[#0F1115]" : "bg-[#FCFCFA]"}`
          : "mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-10"
      }
    >
      {error && (
        <p role="alert" className="m-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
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
          avatar={config.avatar}
          theme={config.theme === "dark" ? "dark" : "light"}
          widgetHost={host}
          streamPath={`/v1/chat/${encodeURIComponent(key)}/stream`}
          feedbackPath={(_, messageID) =>
            `/v1/chat/${encodeURIComponent(key)}/messages/${messageID}/feedback`
          }
          staffPollPath={`/v1/chat/${encodeURIComponent(key)}/staff-messages`}
          submitWidgetPath={(widgetID) =>
            `/v1/chat/${encodeURIComponent(key)}/widgets/${widgetID}/submit`
          }
        />
      )}
    </main>
  );
}
