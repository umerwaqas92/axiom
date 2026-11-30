"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Mic, PhoneCall } from "lucide-react";

import { Badge, Card, PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Voice = {
  provider: "openai" | "elevenlabs";
  voice_id: string;
  language: string;
  greeting: string;
  enabled: boolean;
  provider_ready: boolean;
  updated_at: string;
};

export default function VoicePage() {
  const { workspace } = useAuth();
  const { agent } = useParams<{ agent: string }>();
  const base = workspace ? `/v1/workspaces/${workspace.id}/agents/${agent}/voice` : "";

  const [config, setConfig] = useState<Voice>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!base) return;
    let active = true;
    api<Voice>(base)
      .then((body) => active && setConfig(body))
      .catch((err) => active && setError(err instanceof Error ? err.message : "Could not load voice settings"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [base]);

  function update(patch: Partial<Voice>) {
    setConfig((current) => (current ? { ...current, ...patch } : current));
  }

  async function save() {
    if (!config || !base) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await api<Voice>(base, {
        method: "PUT",
        body: JSON.stringify({
          provider: config.provider,
          voice_id: config.voice_id,
          language: config.language,
          greeting: config.greeting,
          enabled: config.enabled,
        }),
      });
      setConfig(result);
      setNotice("Voice settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save voice settings");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[900px] space-y-4">
      <PageHeader
        title="Voice"
        description="Configure the voice agent used when a phone channel is connected."
        actions={<Badge tone={config?.provider_ready ? "success" : "warning"}>{config?.provider_ready ? "Provider ready" : "Provider key missing"}</Badge>}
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

      {loading || !config ? (
        <Card className="p-8 text-center text-[12px] text-ink-400">Loading voice settings…</Card>
      ) : (
        <>
          <Card className="flex items-start gap-3 p-4">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
              <PhoneCall className="h-4 w-4" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-[11.5px] font-medium">Voice provider</p>
                <Badge tone={config.provider_ready ? "success" : "warning"}>
                  {config.provider_ready ? "Connected" : "Not connected"}
                </Badge>
              </div>
              <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-500">
                {config.provider_ready
                  ? "A voice provider key is configured. These settings are ready for a phone channel."
                  : "Settings are stored, but calls cannot be placed until VOICE_PROVIDER_KEY (or ELEVENLABS_API_KEY) is set on the API. Enabling is blocked without a key."}
              </p>
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="voice-provider">Provider</Label>
                <Select
                  value={config.provider}
                  onValueChange={(value) => update({ provider: value as Voice["provider"] })}
                >
                  <SelectTrigger id="voice-provider" aria-label="Voice provider">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="openai">OpenAI Realtime</SelectItem>
                    <SelectItem value="elevenlabs">ElevenLabs</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="voice-id">Voice</Label>
                <Input
                  id="voice-id"
                  maxLength={120}
                  placeholder={config.provider === "elevenlabs" ? "rachel" : "alloy"}
                  value={config.voice_id}
                  onChange={(event) => update({ voice_id: event.target.value })}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="voice-language">Language</Label>
                <Input
                  id="voice-language"
                  maxLength={20}
                  value={config.language}
                  onChange={(event) => update({ language: event.target.value })}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-ink-100 px-3 py-2.5">
                <div>
                  <p className="text-[11.5px] font-medium">Enable voice</p>
                  <p className="text-[9.5px] text-ink-400">
                    {config.provider_ready ? "Allow calls to use this agent." : "Add a provider key first."}
                  </p>
                </div>
                <Switch
                  aria-label="Enable voice"
                  checked={config.enabled}
                  disabled={!config.provider_ready}
                  onCheckedChange={(value) => update({ enabled: value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="voice-greeting">Greeting</Label>
              <Textarea
                id="voice-greeting"
                rows={3}
                maxLength={600}
                placeholder="Hi, thanks for calling Northwind. How can I help today?"
                value={config.greeting}
                onChange={(event) => update({ greeting: event.target.value })}
              />
            </div>

            <div className="flex items-center justify-between border-t border-ink-100 pt-3">
              <p className="text-[9.5px] text-ink-400">
                {config.updated_at && config.updated_at !== "0001-01-01T00:00:00Z"
                  ? `Last saved ${new Date(config.updated_at).toLocaleString()}`
                  : "Not saved yet"}
              </p>
              <Button onClick={() => void save()} disabled={busy} className="h-8 gap-1.5 text-[11px]">
                <Mic className="h-3.5 w-3.5" /> {busy ? "Saving…" : "Save voice settings"}
              </Button>
            </div>
          </Card>

          <p className="text-[10px] text-ink-400">
            Voice calls are not placed yet. This page persists the provider, voice, language, and greeting
            used once a telephony channel is connected.
          </p>
        </>
      )}
    </div>
  );
}
