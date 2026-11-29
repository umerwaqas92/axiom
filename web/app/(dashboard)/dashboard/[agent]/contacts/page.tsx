"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { Avatar, Badge, Card, PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlusIcon, DownloadIcon } from "@/components/dashboard/icons";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Contact = { id: string; name: string; email: string; external_id: string; phone: string; plan: string; created_at: string };
type ContactDraft = Omit<Contact, "id" | "created_at">;
const blank: ContactDraft = { name: "", email: "", external_id: "", phone: "", plan: "" };

function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted && ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
    else if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) { row.push(cell); cell = ""; }
    else if ((ch === "\n" || ch === "\r") && !quoted) {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); if (row.some((value) => value.trim())) rows.push(row);
      row = []; cell = "";
    } else cell += ch;
  }
  row.push(cell); if (row.some((value) => value.trim())) rows.push(row);
  return rows;
}

export default function ContactsPage() {
  const { workspace } = useAuth();
  const { agent } = useParams<{ agent: string }>();
  const base = workspace ? `/v1/workspaces/${workspace.id}/agents/${agent}/contacts` : "";
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<ContactDraft | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    if (!base) return;
    try { setContacts((await api<{ contacts: Contact[] }>(base)).contacts || []); setError(""); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not load contacts"); }
  }, [base]);
  useEffect(() => { void load(); }, [load]);

  const visible = useMemo(() => contacts.filter((contact) =>
    [contact.name, contact.email, contact.external_id, contact.phone, contact.plan].some((value) => value.toLowerCase().includes(query.toLowerCase()))
  ), [contacts, query]);

  async function save(event: React.FormEvent) {
    event.preventDefault(); if (!draft) return;
    setBusy(true); setError("");
    try { await api(base, { method: "POST", body: JSON.stringify(draft) }); setDraft(null); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not save contact"); }
    finally { setBusy(false); }
  }

  async function remove(contact: Contact) {
    if (!window.confirm(`Remove ${contact.name}?`)) return;
    try { await api(`${base}/${contact.id}`, { method: "DELETE" }); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not remove contact"); }
  }

  function exportCSV() {
    const rows = [["Name", "Email", "External ID", "Phone", "Plan"], ...visible.map((c) => [c.name, c.email, c.external_id, c.phone, c.plan])];
    const csv = rows.map((row) => row.map((value) => `"${value.replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a"); link.href = url; link.download = "contacts.csv"; link.click(); URL.revokeObjectURL(url);
  }

  async function importCSV(file?: File) {
    if (!file) return;
    setBusy(true); setError(""); setNotice("");
    try {
      if (file.size > 256 * 1024) throw new Error("CSV files must be 256 KB or smaller.");
      const rows = parseCSV(await file.text());
      if (rows.length < 2) throw new Error("Add a header row and at least one contact.");
      const headers = rows[0].map((value) => value.trim().toLowerCase().replace(/[ -]/g, "_"));
      const nameIndex = headers.indexOf("name");
      if (nameIndex < 0) throw new Error("CSV must include a Name column.");
      const imported: ContactDraft[] = rows.slice(1, 201).map((row) => ({
        name: row[nameIndex]?.trim() || "",
        email: row[headers.indexOf("email")]?.trim() || "",
        external_id: row[headers.indexOf("external_id")]?.trim() || "",
        phone: row[headers.indexOf("phone")]?.trim() || "",
        plan: row[headers.indexOf("plan")]?.trim() || "",
      })).filter((contact) => contact.name);
      if (!imported.length) throw new Error("No contacts with a Name value were found.");
      let saved = 0;
      for (const contact of imported) { await api(base, { method: "POST", body: JSON.stringify(contact) }); saved++; }
      setNotice(`Imported ${saved} contact${saved === 1 ? "" : "s"}.`);
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not import contacts"); }
    finally { setBusy(false); if (importRef.current) importRef.current.value = ""; }
  }

  return <div className="mx-auto max-w-[1100px] space-y-4">
    <PageHeader title="Contacts" description="Manage the people known to this agent." actions={<>
      <Input ref={importRef} type="file" accept=".csv,text/csv" className="sr-only" aria-label="Import contacts CSV" onChange={(event) => void importCSV(event.target.files?.[0])} />
      <Button variant="outline" size="sm" disabled={busy} onClick={() => importRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[10.5px] h-auto"><DownloadIcon className="h-3 w-3" /> Import CSV</Button>
      <Button variant="default" size="sm" onClick={() => { setError(""); setDraft({ ...blank }); }} className="inline-flex items-center gap-1.5 rounded-lg bg-ink-900 px-3 py-1.5 text-[10.5px] text-white h-auto"><PlusIcon className="h-3.5 w-3.5" /> Add contact</Button>
    </>} />

    <div className="grid gap-3 sm:grid-cols-3">
      {[["Contacts", String(contacts.length), "for this agent"], ["With email", String(contacts.filter((c) => c.email).length), "contactable profiles"], ["Plans", String(new Set(contacts.map((c) => c.plan).filter(Boolean)).size), "distinct plan values"]].map(([label, value, hint]) => <Card key={label} className="p-4"><p className="text-[10px] uppercase tracking-[0.12em] text-ink-400">{label}</p><p className="mt-1 text-[20px] font-semibold">{value}</p><p className="text-[9.5px] text-ink-400">{hint}</p></Card>)}
    </div>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-200/80 px-4 py-3">
        <div className="flex items-center gap-2"><p className="text-[11.5px] font-medium">All contacts</p><Badge>{visible.length}</Badge></div>
        <div className="flex items-center gap-2"><Input aria-label="Search contacts" placeholder="Search contacts" value={query} onChange={(event) => setQuery(event.target.value)} className="h-9 w-48" /><Button variant="outline" size="sm" onClick={exportCSV} className="rounded-lg border border-ink-200 px-3 py-2 text-xs h-auto">Export CSV</Button></div>
      </div>
      {visible.length === 0 ? <p className="p-8 text-center text-sm text-ink-500">{contacts.length ? "No contacts match your search." : "No contacts yet. Add one or import a CSV to get started."}</p> : <div className="overflow-x-auto"><Table className="min-w-[760px]"><TableHeader><TableRow className="text-xs text-ink-400"><TableHead className="px-4">Name</TableHead><TableHead>Email</TableHead><TableHead>External ID</TableHead><TableHead>Phone</TableHead><TableHead>Plan</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader><TableBody>
        {visible.map((contact) => <TableRow key={contact.id}><TableCell className="px-4"><div className="flex items-center gap-2"><Avatar name={contact.name} /><span className="font-medium">{contact.name}</span></div></TableCell><TableCell>{contact.email || "—"}</TableCell><TableCell className="font-mono text-xs">{contact.external_id || "—"}</TableCell><TableCell>{contact.phone || "—"}</TableCell><TableCell>{contact.plan ? <Badge>{contact.plan}</Badge> : "—"}</TableCell><TableCell className="text-right"><Button variant="ghost" size="sm" onClick={() => void remove(contact)} className="text-red-700 underline h-auto">Remove</Button></TableCell></TableRow>)}
      </TableBody></Table></div>}
    </Card>
    <p className="text-xs leading-relaxed text-ink-400">External IDs are unique per agent. CSV imports accept Name, Email, External ID, Phone, and Plan columns; up to 200 rows are imported per file.</p>

    <Panel open={!!draft} onOpenChange={(open) => { if (!open && !busy) setDraft(null); }}><PanelContent><PanelHeader><PanelTitle>Add contact</PanelTitle><PanelDescription>Save contact details for this agent.</PanelDescription></PanelHeader>
      {draft && <form onSubmit={save} className="space-y-3">{([["name", "Name"], ["email", "Email"], ["external_id", "External ID"], ["phone", "Phone"], ["plan", "Plan"]] as const).map(([key, label]) => <Label key={key} className="block space-y-1 text-sm">{label}<Input required={key === "name"} maxLength={key === "name" ? 160 : key === "email" ? 320 : key === "external_id" ? 200 : key === "phone" ? 80 : 120} value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} /></Label>)}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}<Button type="submit" disabled={busy || !draft.name.trim()} className="bg-ink-900 text-white">{busy ? "Saving…" : "Save contact"}</Button>
      </form>}
    </PanelContent></Panel>
  </div>;
}
