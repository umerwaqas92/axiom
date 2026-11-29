import { AgentChat } from "@/components/dashboard/playground-chat";

export default async function ChatPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  return <main className="mx-auto max-w-xl px-4 py-10">
    <AgentChat publicLink title="Chat with the agent" endpoint={`/v1/chat/${encodeURIComponent(key)}/messages`} />
  </main>;
}
