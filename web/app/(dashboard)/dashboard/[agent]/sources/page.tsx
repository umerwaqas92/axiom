"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  FileText,
  Globe,
  HelpCircle,
  Link2,
  Lock,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Ticket,
  Trash2,
  Type,
  Zap,
} from "lucide-react";

import {
  Panel,
  PanelContent,
  PanelDescription,
  PanelFooter,
  PanelHeader,
  PanelTitle,
} from "@/components/dashboard/panel";
import { Badge, Card, PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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

type Kind = "text" | "qa" | "file" | "website";
type Source = {
  id: string;
  kind: Kind;
  name: string;
  bytes: number;
  chunks: number;
  index_error: string;
  indexed_at: string | null;
  created_at: string;
  updated_at: string;
};
type Preview = {
  kind: Kind;
  name: string;
  content: string;
  answer: string;
  chunks: number;
  index_error: string;
};
type DraftFile = { name: string; content: string };
type DraftPair = { question: string; answer: string };
type Draft = {
  id?: string;
  kind: Kind;
  name: string;
  content: string;
  answer: string;
  links: { url: string; checked: boolean }[];
  files: DraftFile[];
  pairs: DraftPair[];
};

const labels: Record<Kind, string> = {
  text: "Text snippet",
  qa: "Q&A",
  file: "Files",
  website: "Website",
};
const sourceFilters: Record<Kind, string> = {
  file: "Files",
  website: "Websites",
  text: "Text snippets",
  qa: "Q&A's",
};
const maxDocumentBytes = 512 * 1024;
const maxExtractedCharacters = 65536;
const sizeBudget = 1024 * 1024;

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
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
      import.meta.url
    ).toString();
    const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    if (pdf.numPages > 100) throw new Error("PDFs can contain at most 100 pages.");
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => ("str" in item ? item.str : "")).join(" "));
    }
    return pages.join("\n\n");
  }
  throw new Error("Choose a .txt, .docx, or text-based .pdf file.");
}

// Website sources keep the crawled text; the URL is the first stored line.
function websiteURL(content: string) {
  const first = content.split("\n")[0]?.trim() ?? "";
  const match = first.match(/^\[(https?:\/\/[^\]]+)\]$/);
  return match ? match[1] : first.startsWith("http") ? first : "";
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function vectorsLabel(count: number) {
  return `${count} vector${count === 1 ? "" : "s"}`;
}

function timeAgo(value?: string | null) {
  if (!value) return "never";
  const seconds = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(value).toLocaleDateString();
}

const addCards: { kind: Kind; label: string; icon: typeof FileText }[] = [
  { kind: "file", label: "Add files", icon: FileText },
  { kind: "website", label: "Add website", icon: Globe },
  { kind: "text", label: "Add text snippet", icon: Type },
  { kind: "qa", label: "Add Q&A's", icon: HelpCircle },
];
const soonCards = [
  { label: "Add Notion pages", icon: BookOpen },
  { label: "Add tickets", icon: Ticket },
  { label: "Add Zendesk macros", icon: Zap },
];

export default function SourcesPage() {
  const { workspace } = useAuth();
  const params = useParams<{ agent: string }>();
  const base = workspace ? `/v1/workspaces/${workspace.id}/agents/${params.agent}/sources` : "";

  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [pageSize, setPageSize] = useState("10");
  const [page, setPage] = useState(1);
  const [bulk, setBulk] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [linksPreview, setLinksPreview] = useState<{ name: string; links: string[] }>();
  const [busy, setBusy] = useState(false);
  const [discovering, setDiscovering] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [autoResync, setAutoResync] = useState(false);

  useEffect(() => {
    setAutoResync(window.localStorage.getItem("axiom:auto-resync") === "1");
  }, []);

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

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    const items = sources.filter(
      (item) =>
        (filter === "all" || item.kind === filter) &&
        item.name.toLowerCase().includes(query.toLowerCase())
    );
    return [...items].sort((a, b) => {
      if (sort === "oldest") return a.created_at.localeCompare(b.created_at);
      if (sort === "name") return a.name.localeCompare(b.name);
      return b.created_at.localeCompare(a.created_at);
    });
  }, [sources, filter, query, sort]);

  const size = Math.min(Number(pageSize), Math.max(1, visible.length));
  const pageCount = Math.max(1, Math.ceil(visible.length / size));
  const current = Math.min(page, pageCount);
  const start = (current - 1) * size;
  const rows = visible.slice(start, start + size);

  useEffect(() => {
    setPage(1);
  }, [query, filter, sort, pageSize]);

  const totalBytes = sources.reduce((sum, item) => sum + item.bytes, 0);
  const totalChunks = sources.reduce((sum, item) => sum + item.chunks, 0);
  const lastSynced = sources.reduce<string | null>((latest, item) => {
    const value = item.indexed_at || item.updated_at;
    return !latest || value > latest ? value : latest;
  }, null);

  function add(kind: Kind) {
    setError("");
    setDraft({
      kind,
      name: "",
      content: "",
      answer: "",
      links: [],
      files: [],
      pairs: [{ question: "", answer: "" }],
    });
  }

  async function show(item: Source) {
    try {
      setPreview(await api<Preview>(`${base}/${item.id}`));
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open source");
    }
  }

  async function showLinks(item: Source) {
    try {
      const body = await api<Preview>(`${base}/${item.id}`);
      const links = Array.from(
        new Set(
          Array.from(body.content.matchAll(/^\[(https?:\/\/[^\]]+)\]$/gm)).map(
            (match) => match[1]
          )
        )
      );
      setLinksPreview({ name: item.name, links });
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open links");
    }
  }

  async function edit(item: Source) {
    try {
      const body = await api<Preview>(`${base}/${item.id}`);
      setError("");
      setDraft({
        id: item.id,
        kind: body.kind,
        name: body.name,
        content: body.kind === "website" ? websiteURL(body.content) : body.content,
        answer: body.answer,
        links: [],
        files: [],
        pairs: [{ question: body.kind === "qa" ? body.content : "", answer: body.answer }],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open source");
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!draft || !canSubmit) return;
    setBusy(true);
    setError("");
    const links = draft.links.filter((link) => link.checked).map((link) => link.url);
    const targets: { name: string; content: string; answer: string }[] = [];
    if (!draft.id && draft.kind === "file") {
      targets.push(...draft.files.map((file) => ({ name: file.name, content: file.content, answer: "" })));
    } else if (!draft.id && draft.kind === "qa") {
      targets.push(
        ...draft.pairs
          .filter((pair) => pair.question.trim() && pair.answer.trim())
          .map((pair) => ({
            name: pair.question.trim().slice(0, 120),
            content: pair.question.trim(),
            answer: pair.answer.trim(),
          }))
      );
    } else {
      targets.push({ name: draft.name, content: draft.content, answer: draft.answer });
    }
    try {
      for (const target of targets) {
        await api(draft.id ? `${base}/${draft.id}` : base, {
          method: draft.id ? "PUT" : "POST",
          body: JSON.stringify({
            kind: draft.kind,
            name: target.name,
            content: target.content,
            answer: target.answer,
            links: draft.kind === "website" ? links : undefined,
          }),
        });
      }
      setDraft(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save source");
    } finally {
      setBusy(false);
    }
  }

  const completePairs = draft?.pairs.filter((pair) => pair.question.trim() && pair.answer.trim()).length ?? 0;
  const canSubmit = !!draft && (
    draft.id
      ? draft.kind === "qa"
        ? completePairs > 0
        : !!draft.name.trim() && !!draft.content.trim()
      : draft.kind === "file"
      ? draft.files.length > 0
      : draft.kind === "qa"
      ? completePairs > 0
      : !!draft.name.trim() && !!draft.content.trim()
  );

  async function fetchSitemap() {
    if (!draft || !draft.content.startsWith("http")) {
      setError("Enter a full website URL starting with https://");
      return;
    }
    setDiscovering(true);
    setError("");
    try {
      const result = await api<{ links: string[] }>(`${base}/sitemap`, {
        method: "POST",
        body: JSON.stringify({ url: draft.content }),
      });
      setDraft({
        ...draft,
        name: draft.name || result.links[0],
        links: result.links.map((url) => ({ url, checked: true })),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read the sitemap");
    } finally {
      setDiscovering(false);
    }
  }

  async function discover() {
    if (!draft || !draft.content.startsWith("http")) {
      setError("Enter a full URL starting with https://");
      return;
    }
    setDiscovering(true);
    setError("");
    try {
      const result = await api<{ links: string[] }>(`${base}/discover`, {
        method: "POST",
        body: JSON.stringify({ url: draft.content }),
      });
      setDraft({
        ...draft,
        name: draft.name || result.links[0],
        links: result.links.map((url) => ({ url, checked: true })),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not fetch links");
    } finally {
      setDiscovering(false);
    }
  }

  async function remove(item: Source) {
    if (!window.confirm(`Remove "${item.name}" and its vectors?`)) return;
    try {
      await api(`${base}/${item.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove source");
    }
  }

  async function removeSelected() {
    if (selected.length === 0) return;
    if (!window.confirm(`Remove ${selected.length} source${selected.length === 1 ? "" : "s"} and their vectors?`))
      return;
    try {
      await api(`${base}/bulk-delete`, {
        method: "POST",
        body: JSON.stringify({ ids: selected }),
      });
      setSelected([]);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove sources");
    }
  }

  async function resync(item: Source) {
    setSyncing(true);
    setError("");
    try {
      await api(`${base}/${item.id}/reindex`, { method: "POST" });
      await load();
      setNotice(`Resynced "${item.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resync source");
    } finally {
      setSyncing(false);
    }
  }

  async function resyncAll() {
    setSyncing(true);
    setError("");
    try {
      const result = await api<{ reindexed: number }>(`${base}/reindex`, { method: "POST" });
      await load();
      setNotice(`Resynced ${result.reindexed} source${result.reindexed === 1 ? "" : "s"}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resync sources");
    } finally {
      setSyncing(false);
    }
  }

  function toggleAutoResync(value: boolean) {
    setAutoResync(value);
    window.localStorage.setItem("axiom:auto-resync", value ? "1" : "0");
    if (value) void resyncAll();
  }

  function toggleSelected(id: string, value: boolean) {
    setSelected((ids) => (value ? [...ids, id] : ids.filter((item) => item !== id)));
  }

  return (
    <div className="mx-auto max-w-[1100px] space-y-5">
      <PageHeader
        title="Data sources"
        description="Everything the agent can learn from. Each source is chunked, embedded with bge-m3, and stored in Qdrant."
        actions={
          <div className="flex items-center gap-3 text-[11px] text-ink-500">
            <span>Last synced {timeAgo(lastSynced)}</span>
            <div className="flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5">
              <span className="font-medium text-ink-600">Auto-resync</span>
              <Switch
                aria-label="Auto-resync"
                checked={autoResync}
                disabled={syncing}
                onCheckedChange={toggleAutoResync}
              />
              <span className="text-ink-400">{autoResync ? "On" : "Off"}</span>
            </div>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {addCards.map(({ kind, label, icon: Icon }) => (
          <Button
            key={kind}
            variant="outline"
            onClick={() => add(kind)}
            className="h-[74px] flex-col items-start justify-between rounded-xl border-ink-200 bg-white p-3 text-left font-normal hover:border-ink-300"
          >
            <Icon className="h-4 w-4 text-ink-700" />
            <span className="text-[11.5px] font-medium text-ink-800">{label}</span>
          </Button>
        ))}
        {soonCards.map(({ label, icon: Icon }) => (
          <span key={label} title="Not connected yet">
            <Button
              variant="outline"
              disabled
              className="h-[74px] w-full flex-col items-start justify-between rounded-xl border-ink-200 bg-white p-3 text-left font-normal"
            >
              <span className="flex w-full items-start justify-between">
                <Icon className="h-4 w-4 text-ink-300" />
                <Lock className="h-3 w-3 text-ink-300" />
              </span>
              <span className="text-[11.5px] font-medium text-ink-400">{label}</span>
            </Button>
          </span>
        ))}
      </div>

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

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[190px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
          <Input
            aria-label="Search sources"
            placeholder="Search…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-9 pl-8 pr-9 text-[12px]"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Resync all sources"
            disabled={syncing || sources.length === 0}
            onClick={() => void resyncAll()}
            className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2 text-ink-400"
          >
            <RotateCcw className={cn("h-3.5 w-3.5", syncing && "animate-spin")} />
          </Button>
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger aria-label="Filter sources" className="h-9 w-[140px] text-[12px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sources</SelectItem>
            {(Object.keys(sourceFilters) as Kind[]).map((kind) => (
              <SelectItem key={kind} value={kind}>
                {sourceFilters[kind]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger aria-label="Sort sources" className="h-9 w-[130px] text-[12px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest</SelectItem>
            <SelectItem value="oldest">Oldest</SelectItem>
            <SelectItem value="name">Name A–Z</SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant={bulk ? "default" : "outline"}
          size="sm"
          onClick={() => {
            setBulk((value) => !value);
            setSelected([]);
          }}
          className={cn("h-9 text-[12px]", bulk && "bg-ink-900 text-white hover:bg-ink-800")}
        >
          {bulk ? "Done selecting" : "Bulk select"}
        </Button>
        {bulk && selected.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => void removeSelected()}
            className="h-9 gap-1.5 text-[12px] text-red-700"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete {selected.length}
          </Button>
        )}
        <div className="ml-auto flex items-center gap-2 text-[11px] text-ink-500">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              totalBytes > sizeBudget ? "bg-amber-500" : "bg-emerald-500"
            )}
          />
          Total size:
          <span className="font-medium text-ink-700">
            {formatBytes(totalBytes)} / 1 MB
          </span>
          <Badge tone="accent">{vectorsLabel(totalChunks)}</Badge>
        </div>
      </div>

      <Card className="overflow-hidden">
        {loading ? (
          <p className="p-6 text-center text-[12px] text-ink-400">Loading data sources…</p>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-[13px] font-medium text-ink-700">No sources yet</p>
            <p className="mt-1 text-[11.5px] text-ink-400">
              Add a file, a website, a text snippet, or a Q&amp;A pair to train this agent.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-ink-100">
            {rows.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-4 py-3 transition hover:bg-ink-50/50">
                {bulk && (
                  <Checkbox
                    aria-label={`Select ${item.name}`}
                    checked={selected.includes(item.id)}
                    onCheckedChange={(value) => toggleSelected(item.id, value === true)}
                  />
                )}
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md border border-ink-200 bg-ink-50 text-ink-500">
                    {item.kind === "website" ? (
                      <Globe className="h-3.5 w-3.5" />
                    ) : item.kind === "file" ? (
                      <FileText className="h-3.5 w-3.5" />
                    ) : item.kind === "qa" ? (
                      <HelpCircle className="h-3.5 w-3.5" />
                    ) : (
                      <Type className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <Button
                      variant="ghost"
                      onClick={() => void edit(item)}
                      className="h-auto max-w-full justify-start truncate p-0 text-left text-[12.5px] font-medium text-ink-800 hover:bg-transparent hover:text-brand-dark hover:underline"
                    >
                      {item.name}
                    </Button>
                    <p className="mt-0.5 truncate text-[10.5px] text-ink-400">
                      Created {new Date(item.created_at).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                      {" · "}
                      {item.kind === "website"
                        ? `${item.chunks} chunks`
                        : `${formatBytes(item.bytes)} · ${item.chunks} chunk${item.chunks === 1 ? "" : "s"}`}
                      {" · "}
                      {labels[item.kind]}
                    </p>
                    {item.index_error && (
                      <p className="mt-0.5 truncate text-[10px] text-red-600" title={item.index_error}>
                        {item.index_error}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {Date.now() - new Date(item.created_at).getTime() < 7 * 86_400_000 && (
                    <Badge tone="success">New</Badge>
                  )}
                  <Badge tone={item.index_error ? "danger" : item.chunks > 0 ? "accent" : "warning"}>
                    {item.index_error
                      ? "Failed"
                      : item.chunks > 0
                      ? `${vectorsLabel(item.chunks)}`
                      : "Not indexed"}
                  </Badge>
                  {item.kind === "website" ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void showLinks(item)}
                      className="hidden h-7 gap-1 px-2 text-[10.5px] text-ink-600 sm:inline-flex"
                    >
                      <Link2 className="h-3 w-3" /> Links
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={syncing}
                      onClick={() => void resync(item)}
                      className="hidden h-7 gap-1 px-2 text-[10.5px] text-ink-600 sm:inline-flex"
                    >
                      <RefreshCw className={cn("h-3 w-3", syncing && "animate-spin")} /> Resync
                    </Button>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label="Source actions" className="h-7 w-7">
                        <MoreHorizontal className="h-3.5 w-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem onClick={() => void show(item)}>
                        <Link2 className="mr-2 h-3.5 w-3.5" /> View content
                      </DropdownMenuItem>
                      {item.kind === "website" && (
                        <DropdownMenuItem onClick={() => void showLinks(item)}>
                          <Globe className="mr-2 h-3.5 w-3.5" /> View links
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onClick={() => void edit(item)}>
                        <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => void resync(item)}>
                        <RefreshCw className="mr-2 h-3.5 w-3.5" /> Resync now
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => void remove(item)}
                        className="text-red-700 focus:text-red-700"
                      >
                        <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[11px] text-ink-500">
          Sources per page
          <Select value={pageSize} onValueChange={setPageSize}>
            <SelectTrigger aria-label="Sources per page" className="h-7 w-[70px] text-[11px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="25">25</SelectItem>
              <SelectItem value="50">50</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-ink-500">
          Page {current} of {pageCount}
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              aria-label="First page"
              disabled={current <= 1}
              onClick={() => setPage(1)}
              className="h-7 w-7"
            >
              <ChevronsLeft className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous page"
              disabled={current <= 1}
              onClick={() => setPage(current - 1)}
              className="h-7 w-7"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next page"
              disabled={current >= pageCount}
              onClick={() => setPage(current + 1)}
              className="h-7 w-7"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Last page"
              disabled={current >= pageCount}
              onClick={() => setPage(pageCount)}
              className="h-7 w-7"
            >
              <ChevronsRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>

      <Panel
        open={!!draft}
        onOpenChange={(open) => {
          if (!open && !busy) setDraft(null);
        }}
      >
        <PanelContent>
          <PanelHeader>
            <PanelTitle>
              {draft?.id ? "Edit" : "Add"} {draft && labels[draft.kind]}
            </PanelTitle>
            <PanelDescription>
              Saving re-chunks the content and replaces its vectors.
            </PanelDescription>
          </PanelHeader>
          {draft && (
            <form onSubmit={save} className="space-y-4">
              {(draft.kind === "text" || draft.kind === "website" || !!draft.id) && (
                <div className="space-y-1.5">
                  <Label htmlFor="source-name">Name</Label>
                  <Input
                    id="source-name"
                    maxLength={160}
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  />
                </div>
              )}

              {draft.kind === "file" && (
                <div className="space-y-2">
                  <Label htmlFor="source-file">
                    Documents (.txt, .docx, .pdf) · up to 5 at a time
                  </Label>
                  <Input
                    id="source-file"
                    type="file"
                    multiple
                    accept=".txt,.docx,.pdf,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={async (e) => {
                      const list = Array.from(e.target.files ?? []);
                      e.target.value = "";
                      if (list.length === 0) return;
                      setBusy(true);
                      setError("");
                      try {
                        const added: DraftFile[] = [];
                        for (const file of list.slice(0, 5)) {
                          if (file.size > maxDocumentBytes) {
                            setError(`${file.name} is larger than 512 KB and was skipped.`);
                            continue;
                          }
                          const content = (await extractDocument(file)).trim();
                          if (!content) {
                            setError(`${file.name} has no readable text (scanned PDFs need OCR).`);
                            continue;
                          }
                          if (content.length > maxExtractedCharacters) {
                            setError(`${file.name} exceeds the 64 KB source limit and was skipped.`);
                            continue;
                          }
                          added.push({ name: file.name, content });
                        }
                        setDraft((current) =>
                          current
                            ? {
                                ...current,
                                files: [...current.files, ...added].slice(0, 5),
                                name: current.name || added[0]?.name || "",
                              }
                            : current
                        );
                      } catch (err) {
                        setError(err instanceof Error ? err.message : "Could not read these documents.");
                      } finally {
                        setBusy(false);
                      }
                    }}
                  />
                  {draft.files.length > 0 && (
                    <ul className="space-y-1 rounded-lg border border-ink-200 p-2">
                      {draft.files.map((file, index) => (
                        <li key={`${file.name}-${index}`} className="flex items-center gap-2 px-1">
                          <FileText className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                          <span className="min-w-0 flex-1 truncate text-[11px] text-ink-600">{file.name}</span>
                          <span className="shrink-0 text-[9.5px] text-ink-400">
                            {Math.max(1, Math.round(file.content.length / 1024))} KB
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Remove ${file.name}`}
                            onClick={() =>
                              setDraft({
                                ...draft,
                                files: draft.files.filter((_, itemIndex) => itemIndex !== index),
                              })
                            }
                            className="h-6 w-6 text-ink-400"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="text-[10px] text-ink-400">
                    Each document becomes its own source and is embedded separately.
                  </p>
                </div>
              )}

              {draft.kind === "website" && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="source-url">Website URL</Label>
                    <div className="flex gap-2">
                      <Input
                        id="source-url"
                        required
                        placeholder="https://example.com"
                        value={draft.content}
                        onChange={(e) =>
                          setDraft({ ...draft, content: e.target.value, links: [] })
                        }
                      />
                      <Button
                        type="button"
                        variant="outline"
                        disabled={discovering || !draft.content.trim()}
                        onClick={() => void discover()}
                      >
                        {discovering ? "Fetching…" : "Fetch links"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={discovering || !draft.content.trim()}
                        onClick={() => void fetchSitemap()}
                      >
                        Sitemap
                      </Button>
                    </div>
                  </div>
                  {draft.links.length > 0 && (
                    <div className="space-y-2 rounded-lg border border-ink-200">
                      <div className="flex items-center justify-between border-b border-ink-100 px-3 py-2">
                        <p className="text-[11.5px] font-medium">
                          We found {draft.links.length} link{draft.links.length === 1 ? "" : "s"}
                        </p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 text-[10.5px]"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              links: draft.links.map((link) => ({
                                ...link,
                                checked: !draft.links.every((item) => item.checked),
                              })),
                            })
                          }
                        >
                          Toggle all
                        </Button>
                      </div>
                      <ul className="max-h-56 space-y-1 overflow-y-auto p-2">
                        {draft.links.map((link, index) => (
                          <li key={link.url} className="flex items-center gap-2 rounded px-1 py-0.5">
                            <Checkbox
                              aria-label={`Crawl ${link.url}`}
                              checked={link.checked}
                              onCheckedChange={(value) =>
                                setDraft({
                                  ...draft,
                                  links: draft.links.map((item, itemIndex) =>
                                    itemIndex === index ? { ...item, checked: value === true } : item
                                  ),
                                })
                              }
                            />
                            <span className="truncate text-[11px] text-ink-600">{link.url}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {draft.links.length === 0 && (
                    <p className="text-[11px] text-ink-400">
                      Fetch links to preview the pages that will be crawled, or import a sitemap.
                      Without a preview up to 20 same-site pages are indexed.
                    </p>
                  )}
                </div>
              )}

              {draft.kind === "text" && (
                <div className="space-y-1.5">
                  <Label htmlFor="source-content">Content</Label>
                  <Textarea
                    id="source-content"
                    maxLength={65536}
                    rows={7}
                    value={draft.content}
                    onChange={(e) => setDraft({ ...draft, content: e.target.value })}
                  />
                </div>
              )}

              {draft.kind === "qa" && (
                <div className="space-y-3">
                  {draft.pairs.map((pair, index) => (
                    <div key={index} className="space-y-2 rounded-lg border border-ink-200 p-3">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-medium text-ink-600">Q&amp;A {index + 1}</p>
                        {draft.pairs.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Remove Q&A ${index + 1}`}
                            onClick={() =>
                              setDraft({
                                ...draft,
                                pairs: draft.pairs.filter((_, itemIndex) => itemIndex !== index),
                              })
                            }
                            className="h-6 w-6 text-ink-400"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor={`qa-question-${index}`}>Question</Label>
                        <Textarea
                          id={`qa-question-${index}`}
                          rows={2}
                          maxLength={65536}
                          value={pair.question}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              pairs: draft.pairs.map((item, itemIndex) =>
                                itemIndex === index ? { ...item, question: e.target.value } : item
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor={`qa-answer-${index}`}>Answer</Label>
                        <Textarea
                          id={`qa-answer-${index}`}
                          rows={3}
                          maxLength={65536}
                          value={pair.answer}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              pairs: draft.pairs.map((item, itemIndex) =>
                                itemIndex === index ? { ...item, answer: e.target.value } : item
                              ),
                            })
                          }
                        />
                      </div>
                    </div>
                  ))}
                  {!draft.id && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setDraft({ ...draft, pairs: [...draft.pairs, { question: "", answer: "" }] })
                      }
                      className="h-7 gap-1 text-[10.5px]"
                    >
                      <Plus className="h-3 w-3" /> Add another Q&amp;A
                    </Button>
                  )}
                </div>
              )}

              {error && (
                <p role="alert" className="text-sm text-red-700">
                  {error}
                </p>
              )}

              <PanelFooter>
                <Button type="button" variant="outline" onClick={() => setDraft(null)} disabled={busy}>
                  Cancel
                </Button>
                <Button type="submit" disabled={busy || !canSubmit}>
                  {busy
                    ? "Indexing…"
                    : draft.id
                    ? "Save changes"
                    : draft.kind === "file"
                    ? `Train ${draft.files.length} file${draft.files.length === 1 ? "" : "s"}`
                    : draft.kind === "qa"
                    ? `Train ${completePairs} Q&A${completePairs === 1 ? "" : "s"}`
                    : "Train source"}
                </Button>
              </PanelFooter>
            </form>
          )}
        </PanelContent>
      </Panel>

      <Panel
        open={!!linksPreview}
        onOpenChange={(open) => !open && setLinksPreview(undefined)}
      >
        <PanelContent className="sm:max-w-lg">
          <PanelHeader>
            <PanelTitle>{linksPreview?.name}</PanelTitle>
            <PanelDescription>
              {linksPreview?.links.length ?? 0} crawled page
              {linksPreview?.links.length === 1 ? "" : "s"} in this source.
            </PanelDescription>
          </PanelHeader>
          <ul className="max-h-[55vh] space-y-1 overflow-y-auto">
            {linksPreview?.links.map((link) => (
              <li key={link}>
                <a
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 rounded-md border border-ink-100 px-2.5 py-2 text-[11px] text-ink-600 hover:border-ink-200 hover:text-brand-dark"
                >
                  <Link2 className="h-3 w-3 shrink-0" />
                  <span className="truncate">{link}</span>
                </a>
              </li>
            ))}
          </ul>
        </PanelContent>
      </Panel>

      <Panel open={!!preview} onOpenChange={(open) => !open && setPreview(null)}>
        <PanelContent className="sm:max-w-[640px]">
          <PanelHeader>
            <PanelTitle>{preview?.name}</PanelTitle>
            <PanelDescription>
              {preview && labels[preview.kind]} · {vectorsLabel(preview?.chunks ?? 0)}
            </PanelDescription>
          </PanelHeader>
          <div className="max-h-[60vh] overflow-auto whitespace-pre-wrap break-words text-sm">
            {preview?.content}
            {preview?.answer && (
              <>
                <hr className="my-4" />
                {preview.answer}
              </>
            )}
          </div>
        </PanelContent>
      </Panel>
    </div>
  );
}
