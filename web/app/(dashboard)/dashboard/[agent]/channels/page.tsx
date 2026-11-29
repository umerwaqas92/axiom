"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { Card, PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function ChannelsPage() {
  const { workspace } = useAuth();
  const { agent } = useParams<{ agent: string }>();
  const path = workspace ? `/v1/workspaces/${workspace.id}/agents/${agent}/channels/chat-link` : "";
  return <div className="mx-auto max-w-[900px] space-y-4">
    <PageHeader
      title="Channels"
      description="Manage how customers reach this agent."
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href={`/dashboard/${agent}/playground/chat-widget`}>Customize chat widget</Link>
        </Button>
      }
    />
    {path && <ChatLink key={path} path={path} canManage={workspace?.role === "owner" || workspace?.role === "member"} />}
  </div>;
}

function ChatLink({ path, canManage }: { path: string; canManage: boolean }) {
  const [key, setKey] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    api<{ key: string }>(path).then((result) => { if (active) setKey(result.key); })
      .catch((error) => { if (active) setMessage(error.message); });
    return () => { active = false; };
  }, [path]);

  async function update(enabled: boolean) {
    setBusy(true);
    setMessage("");
    try {
      const result = await api<{ key: string }>(path, { method: "PUT", body: JSON.stringify({ enabled }) });
      setKey(result.key);
      setMessage(enabled ? "Public chat enabled." : "Public chat disabled.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update channel");
    } finally {
      setBusy(false);
    }
  }

  const href = key ? `/chat/${key}` : "";
  const embed = href ? `<iframe src="${new URL(href, window.location.origin).href}" title="Chat with support" width="420" height="560" style="max-width:100%;border:0" loading="lazy"></iframe>` : "";
  const bubble = href ? `<script async src="${window.location.origin}/chat-bubble.js" data-chat="${href}"></script>` : "";
  async function copy(value: string, success: string) {
    try {
      await navigator.clipboard.writeText(value);
      setMessage(success);
    } catch {
      setMessage("Could not copy to the clipboard.");
    }
  }

  return <Card className="space-y-4 p-5">
    <div><h2 className="font-medium">Public chat link</h2>
      <p className="mt-1 text-sm text-ink-500">Anyone with the link can chat with the published agent.</p></div>
    {key && <div className="flex flex-wrap gap-2">
      <Button variant="outline" asChild><a href={href} target="_blank" rel="noreferrer">Open chat</a></Button>
      <Button variant="outline" onClick={() => void copy(new URL(href, window.location.origin).href, "Link copied.")}>Copy link</Button>
    </div>}
    {key && <section className="space-y-2">
      <Label htmlFor="chat-embed">Website embed</Label>
      <Textarea
        id="chat-embed"
        rows={3}
        readOnly
        value={embed}
        className="rounded-lg bg-ink-50 font-mono text-[11px]"
      />
      <Button variant="outline" onClick={() => void copy(embed, "Embed copied.")}>Copy embed</Button>
      <Label htmlFor="chat-bubble">Floating chat bubble</Label>
      <Textarea
        id="chat-bubble"
        rows={3}
        readOnly
        value={bubble}
        className="rounded-lg bg-ink-50 font-mono text-[11px]"
      />
      <Button variant="outline" onClick={() => void copy(bubble, "Bubble copied.")}>Copy chat bubble</Button>
    </section>}
    {canManage && <Button disabled={busy || key === undefined} onClick={() => void update(!key)}>{key ? "Disable public chat" : "Enable public chat"}</Button>}
    {message && <p role="status" className="text-sm">{message}</p>}
  </Card>;
}
