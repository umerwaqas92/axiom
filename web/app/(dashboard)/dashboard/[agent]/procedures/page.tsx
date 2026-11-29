"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
  Panel,
  PanelContent,
  PanelDescription,
  PanelHeader,
  PanelTitle,
} from "@/components/dashboard/panel";
import { Badge, Card, PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PlusIcon, WorkflowIcon } from "@/components/dashboard/icons";

type Procedure = { id: string; name: string; description: string; steps: string[]; status: "active" | "draft"; created_at: string; updated_at: string };
type Draft = { id?: string; name: string; description: string; steps: string; status: "active" | "draft" };
const templates: Omit<Draft, "id">[] = [
  { name: "Order status lookup", description: "Help customers understand where an order is and what happens next.", status: "draft", steps: "Ask for the order number and the email used at checkout.\nVerify that the details match before discussing the order.\nExplain the latest status and expected delivery window.\nIf tracking is unavailable, explain how the customer can reach support." },
  { name: "Cancel subscription", description: "Handle cancellation requests clearly and confirm the next billing date.", status: "draft", steps: "Confirm the account email.\nAsk why the customer wants to cancel.\nExplain any remaining access or billing period.\nOnly confirm cancellation after a connected billing tool reports success." },
  { name: "Password reset", description: "Guide a customer through account recovery without requesting secrets.", status: "draft", steps: "Confirm the account email.\nDirect the customer to the official password reset flow.\nNever ask for passwords or one-time codes.\nEscalate if the customer still cannot access the account." },
  { name: "Product exchange", description: "Collect the details needed to exchange an item.", status: "draft", steps: "Ask for the order number and item.\nConfirm the requested replacement size or color.\nExplain eligibility and any price difference.\nOnly confirm an exchange after a connected commerce tool reports success." },
];

export default function ProceduresPage() {
  const { workspace } = useAuth();
  const { agent } = useParams<{ agent: string }>();
  const base = workspace ? `/v1/workspaces/${workspace.id}/agents/${agent}/procedures` : "";
  const [items, setItems] = useState<Procedure[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!base) return;
    setLoading(true);
    try { setItems((await api<{ procedures: Procedure[] }>(base)).procedures || []); setError(""); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not load procedures"); }
    finally { setLoading(false); }
  }, [base]);
  useEffect(() => { void load(); }, [load]);

  async function save(event: React.FormEvent) {
    event.preventDefault(); if (!draft) return;
    setBusy(true); setError("");
    try {
      const payload = { name: draft.name, description: draft.description, status: draft.status, steps: draft.steps.split("\n").map((step) => step.trim()).filter(Boolean) };
      await api(draft.id ? `${base}/${draft.id}` : base, { method: draft.id ? "PUT" : "POST", body: JSON.stringify(payload) });
      setDraft(null); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save procedure"); }
    finally { setBusy(false); }
  }

  async function remove(item: Procedure) {
    if (!window.confirm(`Delete procedure “${item.name}”?`)) return;
    try { await api(`${base}/${item.id}`, { method: "DELETE" }); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not delete procedure"); }
  }

  const activeCount = items.filter((item) => item.status === "active").length;
  return <div className="mx-auto max-w-[1100px] space-y-4">
    <PageHeader title="Procedures" description="Write and maintain step-by-step guidance for the agent." actions={<Button variant="default" size="sm" onClick={() => { setError(""); setDraft({ name: "", description: "", steps: "", status: "draft" }); }} className="inline-flex items-center gap-1.5 rounded-lg bg-ink-900 px-3 py-1.5 text-[11px] text-white h-auto"><PlusIcon className="h-3.5 w-3.5" /> Add procedure</Button>} />
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-ink-200/80 pb-2"><p className="text-sm font-medium">My procedures</p><span className="text-xs text-ink-400">{activeCount} active · {items.length - activeCount} draft</span></div>
        {loading ? <Card className="p-5 text-sm text-ink-500">Loading procedures…</Card> : items.length === 0 ? <Card className="p-6 text-center text-sm text-ink-500">No procedures yet. Add a procedure or start from a template.</Card> : items.map((item) => <Card key={item.id} className="p-4">
          <div className="flex items-start justify-between gap-3"><div className="flex items-start gap-2.5"><span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-ink-100 text-ink-600"><WorkflowIcon className="h-3.5 w-3.5" /></span><div><div className="flex flex-wrap items-center gap-2"><p className="text-[12.5px] font-medium">{item.name}</p><Badge tone={item.status === "active" ? "success" : "warning"}>{item.status === "active" ? "Active" : "Draft"}</Badge></div><p className="mt-0.5 text-[10.5px] text-ink-500">{item.description || "No description provided."}</p></div></div><div className="flex gap-1"><Button variant="ghost" size="sm" onClick={() => setDraft({ id: item.id, name: item.name, description: item.description, steps: item.steps.join("\n"), status: item.status })} className="h-auto px-2 py-1 text-xs">Edit</Button><Button variant="ghost" size="sm" onClick={() => void remove(item)} className="h-auto px-2 py-1 text-xs text-red-700">Delete</Button></div></div>
          <ol className="mt-3 space-y-2 rounded-xl border border-ink-200/70 bg-[#FCFCFA] p-3">{item.steps.map((step, index) => <li key={`${index}-${step}`} className="flex items-start gap-2 text-[10px] leading-relaxed text-ink-600"><span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-ink-900 text-[8px] font-medium text-white">{index + 1}</span>{step}</li>)}</ol>
        </Card>)}
      </div>
      <div className="space-y-3">
        <Card className="p-4"><p className="text-sm font-medium">Start from a template</p><p className="mt-0.5 text-xs text-ink-400">Templates create editable drafts.</p><div className="mt-3 space-y-2">{templates.map((template) => <Button key={template.name} variant="outline" size="sm" onClick={() => { setError(""); setDraft({ ...template }); }} className="h-auto w-full justify-start rounded-lg border border-ink-200 p-2.5 text-left"><span><span className="block text-[10.5px] font-medium text-ink-800">{template.name}</span><span className="mt-0.5 block text-[9.5px] text-ink-400">{template.description}</span></span></Button>)}</div></Card>
        <Card className="p-4"><p className="text-sm font-medium">How active procedures work</p><p className="mt-1 text-xs leading-relaxed text-ink-500">Active procedures are added to the agent’s chat guidance. The agent can explain steps, but external changes still need a connected action to complete them.</p></Card>
      </div>
    </div>
    <Panel open={!!draft} onOpenChange={(open) => { if (!open && !busy) setDraft(null); }}><PanelContent><PanelHeader><PanelTitle>{draft?.id ? "Edit procedure" : "Add procedure"}</PanelTitle><PanelDescription>Active procedures guide the agent when the customer’s request matches.</PanelDescription></PanelHeader>{draft && <form onSubmit={save} className="space-y-3"><Label className="block space-y-1 text-sm">Name<Input required maxLength={160} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Label><Label className="block space-y-1 text-sm">Description<Input maxLength={1000} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></Label><Label className="block space-y-1 text-sm">Steps <span className="text-xs text-ink-400">one per line, up to 12</span><Textarea required maxLength={7000} rows={8} value={draft.steps} onChange={(event) => setDraft({ ...draft, steps: event.target.value })} placeholder="Verify the customer’s account…\nExplain the available options…" /></Label><Label className="block space-y-1 text-sm">Status<Select value={draft.status} onValueChange={(status) => setDraft({ ...draft, status: status as Draft["status"] })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="draft">Draft</SelectItem><SelectItem value="active">Active</SelectItem></SelectContent></Select></Label>{error && <p role="alert" className="text-sm text-red-700">{error}</p>}<Button type="submit" disabled={busy || !draft.name.trim() || !draft.steps.trim()} className="bg-ink-900 text-white">{busy ? "Saving…" : "Save procedure"}</Button></form>}</PanelContent></Panel>
  </div>;
}
