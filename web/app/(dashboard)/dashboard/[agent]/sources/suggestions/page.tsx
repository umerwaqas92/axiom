"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowUpRight, Lightbulb, RefreshCw, ThumbsDown } from "lucide-react";

import { Badge, Card, PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Suggestion = {
  question: string;
  reason: "missing" | "unhelpful";
  count: number;
  sample: string;
  last_seen: string;
};

const reasonLabel: Record<Suggestion["reason"], string> = {
  missing: "Missing content",
  unhelpful: "Unhelpful answer",
};

export default function SuggestionsPage() {
  const { workspace } = useAuth();
  const params = useParams<{ agent: string }>();
  const base = workspace
    ? `/v1/workspaces/${workspace.id}/agents/${params.agent}/suggestions`
    : "";

  const [items, setItems] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("critical");
  const [draft, setDraft] = useState<Suggestion>();
  const [answer, setAnswer] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!base) return;
    setLoading(true);
    try {
      const result = await api<{ suggestions: Suggestion[] }>(
        `${base}?filter=${filter}&sort=${sort}`
      );
      setItems(result.suggestions || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load suggestions");
    } finally {
      setLoading(false);
    }
  }, [base, filter, sort]);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate(suggestion: Suggestion) {
    setDraft(suggestion);
    setAnswer("");
    setName(suggestion.question.slice(0, 120));
    setError("");
    setNotice("");
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    if (!draft || !base) return;
    setBusy(true);
    setError("");
    try {
      await api(`${base}/create`, {
        method: "POST",
        body: JSON.stringify({ question: draft.question, answer, name }),
      });
      setDraft(undefined);
      setNotice("Q&A source created and indexed.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the source");
    } finally {
      setBusy(false);
    }
  }

  async function dismiss(suggestion: Suggestion) {
    if (!base) return;
    try {
      await api(`${base}/dismiss`, {
        method: "POST",
        body: JSON.stringify({ question: suggestion.question }),
      });
      setItems((current) => current.filter((item) => item.question !== suggestion.question));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not dismiss suggestion");
    }
  }

  return (
    <div className="mx-auto max-w-[1100px] space-y-4">
      <PageHeader
        title="Suggestions"
        description="Spot issues in your knowledge base, whether it's conflicting information across sources or missing content your users are asking for."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void load()}
            disabled={loading}
            className="h-8 gap-1.5 text-[11px]"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} /> Refresh
          </Button>
        }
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

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] text-ink-500">Filter by</span>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger aria-label="Filter suggestions" className="h-8 w-[150px] text-[11.5px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="missing">Missing content</SelectItem>
            <SelectItem value="unhelpful">Unhelpful answers</SelectItem>
          </SelectContent>
        </Select>
        <span className="ml-2 text-[11px] text-ink-500">Sort by</span>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger aria-label="Sort suggestions" className="h-8 w-[140px] text-[11.5px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="critical">Most critical</SelectItem>
            <SelectItem value="newest">Newest</SelectItem>
          </SelectContent>
        </Select>
        <Badge className="ml-auto">{items.length} open</Badge>
      </div>

      {loading ? (
        <Card className="p-8 text-center text-[12px] text-ink-400">Loading suggestions…</Card>
      ) : items.length === 0 ? (
        <Card className="grid place-items-center gap-3 px-6 py-14 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-600">
            <Lightbulb className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[13px] font-medium text-ink-700">
              {filter === "all" ? "No suggestions yet.." : "No suggestions in this filter."}
            </p>
            <p className="mx-auto mt-1 max-w-md text-[11.5px] leading-relaxed text-ink-400">
              {filter === "all"
                ? "We'll proactively identify problems in your knowledge base and highlight them here, using insights from actual user inquiries."
                : "Try another filter — dismissed and trained suggestions stay hidden."}
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="text-[11px]">
            <Link href={`/dashboard/${params.agent}/sources`}>
              Review data sources <ArrowUpRight className="ml-1 h-3 w-3" />
            </Link>
          </Button>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <Card key={item.question} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={item.reason === "unhelpful" ? "danger" : "warning"}>
                      {item.reason === "unhelpful" ? (
                        <ThumbsDown className="h-2.5 w-2.5" />
                      ) : (
                        <Lightbulb className="h-2.5 w-2.5" />
                      )}
                      {reasonLabel[item.reason]}
                    </Badge>
                    <span className="text-[10px] text-ink-400">
                      Asked {item.count} time{item.count === 1 ? "" : "s"} · last{" "}
                      {new Date(item.last_seen).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-2 text-[13px] font-medium text-ink-800">{item.question}</p>
                  <p className="mt-1 line-clamp-3 whitespace-pre-wrap rounded-lg border border-ink-100 bg-[#FCFCFA] px-2.5 py-2 text-[11px] leading-relaxed text-ink-500">
                    {item.sample}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button size="sm" onClick={() => openCreate(item)} className="h-8 text-[11px]">
                    Create Q&amp;A
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void dismiss(item)}
                    className="h-8 text-[11px] text-ink-500"
                  >
                    Dismiss
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!draft} onOpenChange={(open) => !open && setDraft(undefined)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create a Q&amp;A source</DialogTitle>
            <DialogDescription>
              This pair is vectorized immediately and used in future replies.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={create} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="suggestion-question">Question</Label>
              <Textarea
                id="suggestion-question"
                required
                rows={2}
                value={draft?.question ?? ""}
                readOnly
                className="bg-ink-50 text-[12px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="suggestion-name">Source name</Label>
              <Input
                id="suggestion-name"
                required
                maxLength={160}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="suggestion-answer">Answer</Label>
              <Textarea
                id="suggestion-answer"
                required
                rows={5}
                maxLength={65536}
                placeholder="Write the answer the agent should give."
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDraft(undefined)}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={busy || !answer.trim() || !name.trim()}>
                {busy ? "Training…" : "Save & index"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
