"use client";

import { Textarea } from "@/components/ui/textarea";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Badge, Card, PageHeader } from "@/components/dashboard/ui";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Kind = "text" | "qa" | "file" | "website";
type Source = { id: string; kind: Kind; name: string; bytes: number; created_at: string };
type Draft = { kind: Kind; name: string; content: string; answer: string };
const labels: Record<Kind, string> = { text: "Text", qa: "Q&A", file: "Document", website: "Website URL" };
const inputClass = "w-full rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ink-300";
const maxDocumentBytes = 512 * 1024;
const maxExtractedCharacters = 65536;

async function extractDocument(file: File): Promise<string> {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "txt") return file.text();
  if (extension === "docx") {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return result.value;
  }
  if (extension === "pdf") {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
    const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    if (pdf.numPages > 100) throw new Error("PDFs can contain at most 100 pages.");
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => "str" in item ? item.str : "").join(" "));
    }
    return pages.join("\n\n");
  }
  throw new Error("Choose a .txt, .docx, or text-based .pdf file.");
}

export default function SourcesPage() {
  const { workspace } = useAuth();
  const params = useParams<{ agent: string }>();
  const base = workspace ? `/v1/workspaces/${workspace.id}/agents/${params.agent}/sources` : "";
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [preview, setPreview] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!base) return;
    setLoading(true);
    try {
      const result = await api<{ sources: Source[] }>(base);
      setSources(result.sources || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load sources");
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => { void load(); }, [load]);

  function add(kind: Kind) {
    setError("");
    setDraft({ kind, name: "", content: "", answer: "" });
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!draft) return;
    setBusy(true);
    try {
      await api(base, { method: "POST", body: JSON.stringify(draft) });
      setDraft(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save source");
    } finally {
      setBusy(false);
    }
  }

  async function show(item: Source) {
    try {
      setPreview(await api<Draft>(`${base}/${item.id}`));
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open source");
    }
  }

  async function remove(item: Source) {
    if (!window.confirm(`Remove "${item.name}"?`)) return;
    try {
      await api(`${base}/${item.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove source");
    }
  }

  const visible = sources.filter((item) =>
    (filter === "all" || item.kind === filter) && item.name.toLowerCase().includes(query.toLowerCase())
  );

  function exportSources() {
    const rows = [["Name", "Type", "Bytes", "Created"], ...visible.map((s) => [s.name, labels[s.kind], String(s.bytes), s.created_at])];
    const csv = rows.map((row) => row.map((value) => `"${value.replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "sources.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-[1100px] space-y-4">
      <PageHeader title="Data sources" description="Manage content saved for this agent." />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(["file", "website", "text", "qa"] as Kind[]).map((kind) => (
          <Button variant="outline" size="sm" key={kind} onClick={() => add(kind)} className="rounded-xl border border-ink-200 bg-white p-4 text-left text-sm font-medium hover:border-ink-400 h-auto">Add {labels[kind]}</Button>
        ))}
      </div>
      <p className="text-xs text-ink-500">Upload text, Word, or text-based PDF documents. Scanned PDFs need OCR before their text can be imported.</p>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-ink-200 p-4">
          <span className="text-sm font-medium">Sources</span><Badge>{sources.length}</Badge>
          <Input aria-label="Search sources" placeholder="Search sources" value={query} onChange={(e) => setQuery(e.target.value)} className={inputClass + " sm:ml-auto sm:w-48"}  />
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger aria-label="Filter sources" className="h-9 w-full sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sources</SelectItem>
              {(Object.keys(labels) as Kind[]).map((kind) => (
                <SelectItem key={kind} value={kind}>
                  {labels[kind]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={exportSources} className="rounded-lg border border-ink-200 px-3 py-2 text-xs h-auto">Export CSV</Button>
        </div>
        {loading ? <p className="p-4 text-sm">Loading sources…</p> : visible.length === 0 ? <p className="p-4 text-sm text-ink-500">No sources found.</p> : (
          <div className="overflow-x-auto"><Table className="min-w-[600px]">
            <TableHeader className="text-xs text-ink-400"><TableRow className="border-0 hover:bg-transparent"><TableHead className="p-4">Source</TableHead><TableHead>Type</TableHead><TableHead>Size</TableHead><TableHead>Added</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
            <TableBody>{visible.map((s) => <TableRow key={s.id} className="border-t border-ink-100">
              <TableCell className="p-4 font-medium">{s.name}</TableCell><TableCell>{labels[s.kind]}</TableCell><TableCell>{s.bytes.toLocaleString()} bytes</TableCell><TableCell>{new Date(s.created_at).toLocaleDateString()}</TableCell>
              <TableCell className="space-x-3 pr-4 text-right"><Button variant="ghost" size="sm" onClick={() => void show(s)} className="underline h-auto">View</Button><Button variant="ghost" size="sm" onClick={() => void remove(s)} className="text-red-700 underline h-auto">Remove</Button></TableCell>
            </TableRow>)}</TableBody>
          </Table></div>
        )}
      </Card>
      <Dialog open={!!draft} onOpenChange={(open) => { if (!open && !busy) setDraft(null); }}>
        <DialogContent><DialogHeader><DialogTitle>Add {draft && labels[draft.kind]}</DialogTitle><DialogDescription>Save content for this agent.</DialogDescription></DialogHeader>
          {draft && <form onSubmit={save} className="space-y-4">
            <Label className="block space-y-1 text-sm">Name<Input required maxLength={160} className={inputClass} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })}  /></Label>
            {draft.kind === "file" && <Label className="block space-y-1 text-sm">Document (.txt, .docx, .pdf)<Input type="file" accept=".txt,.docx,.pdf,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" required onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.size > maxDocumentBytes) { setError("Documents must be 512 KB or smaller."); e.target.value = ""; return; }
              setBusy(true); setError("");
              try {
                const content = (await extractDocument(file)).trim();
                if (!content) throw new Error("No readable text was found. Scanned PDFs need OCR.");
                if (content.length > maxExtractedCharacters) throw new Error("Extracted text exceeds the 64 KB source limit.");
                setDraft((current) => current ? { ...current, name: current.name || file.name, content } : current);
              } catch (err) {
                setError(err instanceof Error ? err.message : "Could not read this document.");
                e.target.value = "";
              } finally { setBusy(false); }
            }} /></Label>}
            {draft.kind !== "file" && <Label className="block space-y-1 text-sm">{draft.kind === "qa" ? "Question" : draft.kind === "website" ? "Website URL" : "Content"}
              <Textarea required maxLength={65536} rows={draft.kind === "text" ? 7 : 2} className={inputClass} value={draft.content} onChange={(e) => setDraft({ ...draft, content: e.target.value })} /></Label>}
            {draft.kind === "qa" && <Label className="block space-y-1 text-sm">Answer<Textarea required maxLength={65536} rows={4} className={inputClass} value={draft.answer} onChange={(e) => setDraft({ ...draft, answer: e.target.value })} /></Label>}
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <Button variant="default" size="sm" disabled={busy || !draft.content.trim()} className="rounded-lg bg-ink-900 px-4 py-2 text-sm text-white disabled:opacity-50 h-auto">{busy ? "Saving…" : "Save source"}</Button>
          </form>}
        </DialogContent>
      </Dialog>
      <Dialog open={!!preview} onOpenChange={(open) => { if (!open) setPreview(null); }}>
        <DialogContent><DialogHeader><DialogTitle>{preview?.name}</DialogTitle><DialogDescription>{preview && labels[preview.kind]}</DialogDescription></DialogHeader>
          <div className="max-h-[60vh] overflow-auto whitespace-pre-wrap break-words text-sm">{preview?.content}{preview?.answer && <><hr className="my-4" />{preview.answer}</>}</div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
