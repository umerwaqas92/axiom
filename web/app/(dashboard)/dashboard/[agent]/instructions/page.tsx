"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import { Card, PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type Instructions = { instructions: string; guardrails: string; temperature: number };

export default function InstructionsPage() {
  const { workspace } = useAuth();
  const { agent } = useParams<{ agent: string }>();
  const [value, setValue] = useState<Instructions>({
    instructions: "",
    guardrails: "",
    temperature: 0.3,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const path = workspace
    ? `/v1/workspaces/${workspace.id}/agents/${agent}/instructions`
    : "";

  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    setLoading(true);
    api<Instructions>(path)
      .then((result) => {
        if (!cancelled) {
          setValue(result);
          setMessage("");
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setMessage(error instanceof Error ? error.message : "Could not load instructions");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      await api(path, { method: "PUT", body: JSON.stringify(value) });
      setMessage("Instructions saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save instructions");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1100px] space-y-4">
      <PageHeader
        title="Instructions"
        description="Define the agent's role, tone, and boundaries."
      />

      <form onSubmit={save} className="space-y-4">
        <Card className="space-y-5 p-4">
          <div className="space-y-2">
            <Label htmlFor="instructions">Base instructions</Label>
            <Textarea
              id="instructions"
              disabled={loading}
              maxLength={30000}
              rows={10}
              value={value.instructions}
              onChange={(e) => setValue({ ...value, instructions: e.target.value })}
              className="min-h-[220px] rounded-lg border-ink-200 bg-[#FCFCFA] p-3 font-mono text-[11px] leading-relaxed"
            />
            <p className="text-[9.5px] text-ink-400">Markdown supported · autosaves to draft</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="guardrails">Guardrails</Label>
            <Textarea
              id="guardrails"
              disabled={loading}
              maxLength={30000}
              rows={7}
              value={value.guardrails}
              onChange={(e) => setValue({ ...value, guardrails: e.target.value })}
              className="min-h-[150px] rounded-lg border-ink-200 bg-[#FCFCFA] p-3 font-mono text-[11px] leading-relaxed"
            />
            <p className="text-[9.5px] text-ink-400">
              Behavioural rules the agent must never break.
            </p>
          </div>

          <div className="max-w-sm space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="temperature">Temperature</Label>
              <span className="text-[11px] text-ink-500">{value.temperature.toFixed(1)}</span>
            </div>
            <Slider
              id="temperature"
              aria-label="Temperature"
              disabled={loading}
              min={0}
              max={1}
              step={0.1}
              value={[value.temperature]}
              onValueChange={([next]) => setValue({ ...value, temperature: next })}
            />
            <p className="text-[9.5px] text-ink-400">
              Lower is focused and repeatable. Higher is more exploratory.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button type="submit" size="sm" disabled={saving || loading}>
              {saving ? "Saving…" : "Save instructions"}
            </Button>
            {message && (
              <p role="status" className="text-[11px] text-ink-500">
                {message}
              </p>
            )}
          </div>
        </Card>
      </form>
    </div>
  );
}
