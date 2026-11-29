"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { Card, PageHeader } from "@/components/dashboard/ui";

type Instructions = { instructions: string; guardrails: string; temperature: number };

export default function InstructionsPage() {
  const { workspace } = useAuth();
  const { agent } = useParams<{ agent: string }>();
  const [value, setValue] = useState<Instructions>({ instructions: "", guardrails: "", temperature: 0.3 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const path = workspace ? `/v1/workspaces/${workspace.id}/agents/${agent}/instructions` : "";

  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    setLoading(true);
    api<Instructions>(path).then((result) => {
      if (!cancelled) { setValue(result); setMessage(""); }
    }).catch((error) => {
      if (!cancelled) setMessage(error instanceof Error ? error.message : "Could not load instructions");
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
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

  return <div className="mx-auto max-w-[1100px] space-y-4">
    <PageHeader title="Instructions" description="Define the agent’s role, tone, and boundaries." />
    <form onSubmit={save} className="space-y-4">
      <Card className="space-y-4 p-4">
        <label className="block text-sm font-medium">Base instructions
          <textarea disabled={loading} maxLength={30000} rows={10} value={value.instructions} onChange={(e) => setValue({ ...value, instructions: e.target.value })} className="mt-2 w-full rounded-lg border border-ink-200 p-3 text-sm" />
        </label>
        <label className="block text-sm font-medium">Guardrails
          <textarea disabled={loading} maxLength={30000} rows={7} value={value.guardrails} onChange={(e) => setValue({ ...value, guardrails: e.target.value })} className="mt-2 w-full rounded-lg border border-ink-200 p-3 text-sm" />
        </label>
        <label className="block max-w-sm text-sm font-medium">Temperature {value.temperature.toFixed(1)}
          <input disabled={loading} type="range" min="0" max="1" step="0.1" value={value.temperature} onChange={(e) => setValue({ ...value, temperature: Number(e.target.value) })} className="mt-2 block w-full" />
        </label>
        <button disabled={saving || loading} className="rounded-lg bg-ink-900 px-4 py-2 text-sm text-white disabled:opacity-50">{saving ? "Saving…" : "Save instructions"}</button>
        {message && <p role="status" className="text-sm">{message}</p>}
      </Card>
    </form>
  </div>;
}
