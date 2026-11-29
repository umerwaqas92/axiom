"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ListFilter, ShieldCheck } from "lucide-react";

import { Card, PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Guardrails = {
  rate_limit: number;
  rate_window: number;
  rate_message: string;
  spam_enabled: boolean;
  spam_rules: string;
  blocked_list: string;
};

export default function GuardrailsPage() {
  const { workspace } = useAuth();
  const { agent } = useParams<{ agent: string }>();
  const base = workspace ? `/v1/workspaces/${workspace.id}/agents/${agent}/guardrails` : "";
  const [config, setConfig] = useState<Guardrails>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<"rate" | "spam" | "block" | "">("");

  useEffect(() => {
    if (!base) return;
    let active = true;
    api<Guardrails>(base)
      .then((body) => active && setConfig(body))
      .catch((err) => active && setError(err instanceof Error ? err.message : "Could not load guardrails"));
    return () => {
      active = false;
    };
  }, [base]);

  function update(patch: Partial<Guardrails>) {
    setConfig((current) => (current ? { ...current, ...patch } : current));
  }

  async function save(section: "rate" | "spam" | "block") {
    if (!config || !base) return;
    setBusy(section);
    setError("");
    setNotice("");
    try {
      const result = await api<Guardrails>(base, {
        method: "PUT",
        body: JSON.stringify(config),
      });
      setConfig(result);
      setNotice(
        section === "rate"
          ? "Rate limit saved."
          : section === "spam"
          ? "Spam detection saved."
          : "Blocklist saved."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save guardrails");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="mx-auto max-w-[900px] space-y-4">
      <PageHeader
        title="Guardrails"
        description="Protect the agent from abuse and keep replies inside the topics you allow."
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

      {!config ? (
        <Skeleton className="h-[420px] w-full" />
      ) : (
        <Tabs defaultValue="protection">
          <TabsList className="grid w-full max-w-[360px] grid-cols-2">
            <TabsTrigger value="protection" className="gap-1.5 text-[11.5px]">
              <ShieldCheck className="h-3.5 w-3.5" /> Auto protection
            </TabsTrigger>
            <TabsTrigger value="blocklists" className="gap-1.5 text-[11.5px]">
              <ListFilter className="h-3.5 w-3.5" /> Blocklists
            </TabsTrigger>
          </TabsList>

          <TabsContent value="protection" className="mt-3 space-y-3">
            <Card className="space-y-4 p-5">
              <div>
                <h2 className="text-[12.5px] font-medium">Rate limit</h2>
                <p className="mt-0.5 text-[11px] leading-relaxed text-ink-500">
                  Limit the number of messages sent to this chat link from the embed and public
                  widget, so one visitor cannot flood the agent.
                </p>
              </div>
              <div className="rounded-xl border border-ink-100 p-4">
                <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-ink-600">
                  Limit to
                  <Input
                    aria-label="Rate limit messages"
                    type="number"
                    min={0}
                    max={100}
                    value={config.rate_limit}
                    onChange={(event) => update({ rate_limit: Number(event.target.value) || 0 })}
                    className="h-8 w-20 text-[11.5px]"
                  />
                  messages every
                  <Input
                    aria-label="Rate limit window"
                    type="number"
                    min={1}
                    max={86400}
                    value={config.rate_window}
                    onChange={(event) => update({ rate_window: Number(event.target.value) || 60 })}
                    className="h-8 w-20 text-[11.5px]"
                  />
                  seconds.
                  <span className="text-[10px] text-ink-400">0 turns the limit off.</span>
                </div>
                <div className="mt-3 space-y-1.5">
                  <Label htmlFor="rate-message" className="text-[11px]">
                    Message to show when the limit is hit
                  </Label>
                  <Input
                    id="rate-message"
                    maxLength={200}
                    placeholder="You're sending messages too quickly. Please wait a moment."
                    value={config.rate_message}
                    onChange={(event) => update({ rate_message: event.target.value })}
                    className="h-8 text-[11.5px]"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  onClick={() => void save("rate")}
                  disabled={busy === "rate"}
                  className="bg-ink-900 text-white hover:bg-ink-800"
                  size="sm"
                >
                  {busy === "rate" ? "Saving…" : "Save"}
                </Button>
              </div>
            </Card>

            <Card className="space-y-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[12.5px] font-medium">Spam detection</h2>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-ink-500">
                    Reject messages that look like spam before they reach the model — mass links,
                    repeated characters, and shouting.
                  </p>
                </div>
                <Switch
                  aria-label="Spam detection"
                  checked={config.spam_enabled}
                  onCheckedChange={(value) => update({ spam_enabled: value })}
                />
              </div>
              <div className="rounded-xl border border-ink-100 p-4">
                <Label htmlFor="spam-rules" className="text-[11px]">
                  What counts as spam for this agent
                </Label>
                <Textarea
                  id="spam-rules"
                  rows={6}
                  maxLength={4000}
                  value={config.spam_rules}
                  onChange={(event) => update({ spam_rules: event.target.value })}
                  className="mt-2 text-[11.5px]"
                />
              </div>
              <div className="flex justify-end">
                <Button
                  onClick={() => void save("spam")}
                  disabled={busy === "spam"}
                  className="bg-ink-900 text-white hover:bg-ink-800"
                  size="sm"
                >
                  {busy === "spam" ? "Saving…" : "Save"}
                </Button>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="blocklists" className="mt-3 space-y-3">
            <Card className="space-y-4 p-5">
              <div>
                <h2 className="text-[12.5px] font-medium">Blocked words and phrases</h2>
                <p className="mt-0.5 text-[11px] leading-relaxed text-ink-500">
                  One term per line. Any visitor message containing a term is rejected before it is
                  answered or saved.
                </p>
              </div>
              <Textarea
                aria-label="Blocked words"
                rows={9}
                maxLength={4000}
                placeholder={"crypto\nfree money\naccount password"}
                value={config.blocked_list}
                onChange={(event) => update({ blocked_list: event.target.value })}
                className="font-mono text-[11.5px]"
              />
              <div className="flex justify-end">
                <Button
                  onClick={() => void save("block")}
                  disabled={busy === "block"}
                  className="bg-ink-900 text-white hover:bg-ink-800"
                  size="sm"
                >
                  {busy === "block" ? "Saving…" : "Save"}
                </Button>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
