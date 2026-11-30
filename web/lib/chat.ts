export type ChatSource = {
  name: string;
  url?: string;
  snippet: string;
};

export type ChatWidgetField = {
  name: string;
  label: string;
  type: string;
  required: boolean;
};

export type ChatWidget = {
  id: string;
  kind: "card" | "form";
  title: string;
  body: string;
  button_label: string;
  url: string;
  fields: ChatWidgetField[];
};

export type StreamDone = {
  conversationID: string;
  messageID: string;
  sources: ChatSource[];
  widgets: ChatWidget[];
  paused: boolean;
};

type StreamEvent = {
  type: "delta" | "done" | "error";
  content?: string;
  conversation_id?: string;
  message_id?: string;
  sources?: ChatSource[];
  widgets?: ChatWidget[];
  detail?: string;
  paused?: boolean;
};

/**
 * POSTs to an SSE chat endpoint through the Next.js proxy and forwards each
 * text delta. Resolves with the saved conversation and message ids.
 */
export async function streamChat(
  path: string,
  body: unknown,
  onDelta: (text: string) => void,
  headers: Record<string, string> = {}
): Promise<StreamDone> {
  const res = await fetch(`/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    credentials: "include",
    cache: "no-store",
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let message = res.statusText || "Request failed";
    try {
      const payload = await res.json();
      message = payload.detail || payload.title || message;
    } catch {
      // keep status text
    }
    throw new Error(message);
  }
  if (!res.body) throw new Error("This browser cannot stream replies");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let done: StreamDone | undefined;

  const handle = (block: string) => {
    for (const line of block.split("\n")) {
      if (!line.startsWith("data:")) continue;
      const raw = line.slice(5).trim();
      if (!raw) continue;
      let event: StreamEvent;
      try {
        event = JSON.parse(raw) as StreamEvent;
      } catch {
        continue;
      }
      if (event.type === "delta" && event.content) onDelta(event.content);
      if (event.type === "error") throw new Error(event.detail || "The reply failed");
      if (event.type === "done") {
        done = {
          conversationID: event.conversation_id ?? "",
          messageID: event.message_id ?? "",
          sources: event.sources ?? [],
          widgets: event.widgets ?? [],
          paused: event.paused ?? false,
        };
      }
    }
  };

  for (;;) {
    const { value, done: finished } = await reader.read();
    if (value) buffer += decoder.decode(value, { stream: true });
    let boundary = buffer.indexOf("\n\n");
    while (boundary !== -1) {
      handle(buffer.slice(0, boundary));
      buffer = buffer.slice(boundary + 2);
      boundary = buffer.indexOf("\n\n");
    }
    if (finished) break;
  }
  if (buffer.trim()) handle(buffer);
  if (!done) throw new Error("The reply stream ended early");
  return done;
}
