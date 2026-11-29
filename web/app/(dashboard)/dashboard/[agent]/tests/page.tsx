"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
import { Badge, Card, PageHeader, Stat } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { CheckCircle, FlaskIcon, PlayIcon, PlusIcon } from "@/components/dashboard/icons";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type AgentTest = { id: string; name: string; question: string; expected_text: string; runs: number; last_status: "not_run" | "passed" | "failed"; last_reply: string; updated_at: string };
type TestDraft = { id?: string; name: string; question: string; expected_text: string };
type RunResult = { passed: boolean; reply: string; expected_text: string; created_at: string };
type SuiteResult = { test_id: string; name: string; question: string; passed: boolean; reply: string; expected_text: string };
type SuiteRun = { id: number; total: number; passed: number; results: SuiteResult[]; created_at: string };
const statusLabel = { not_run: "Not run", passed: "Passed", failed: "Failed" } as const;

export default function TestsPage() {
  const { workspace } = useAuth();
  const { agent } = useParams<{ agent: string }>();
  const base = workspace ? `/v1/workspaces/${workspace.id}/agents/${agent}/tests` : "";
  const [items, setItems] = useState<AgentTest[]>([]);
  const [draft, setDraft] = useState<TestDraft | null>(null);
  const [selected, setSelected] = useState<AgentTest | null>(null);
  const [results, setResults] = useState<Record<string, RunResult>>({});
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | AgentTest["last_status"]>("all");
  const [busyID, setBusyID] = useState("");
  const [busyAll, setBusyAll] = useState(false);
  const [suites, setSuites] = useState<SuiteRun[]>([]);
  const [expanded, setExpanded] = useState<number | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!base) return;
    setLoading(true);
    try {
      const [tests, runs] = await Promise.all([
        api<{ tests: AgentTest[] }>(base),
        api<{ runs: SuiteRun[] }>(base + "/runs").catch(() => ({ runs: [] })),
      ]);
      setItems(tests.tests || []);
      setSuites(runs.runs || []);
      setError("");
    }
    catch (err) { setError(err instanceof Error ? err.message : "Could not load tests"); }
    finally { setLoading(false); }
  }, [base]);
  useEffect(() => { void load(); }, [load]);

  const visible = useMemo(() => items.filter((item) => (filter === "all" || item.last_status === filter) && `${item.name} ${item.question}`.toLowerCase().includes(query.toLowerCase())), [filter, items, query]);
  const hasRun = items.filter((item) => item.last_status !== "not_run");
  const latestSuite = suites[0];
  const passRate = latestSuite
    ? `${Math.round((latestSuite.passed / Math.max(1, latestSuite.total)) * 100)}%`
    : hasRun.length
    ? `${Math.round(hasRun.filter((item) => item.last_status === "passed").length / hasRun.length * 100)}%`
    : "—";
  const totalRuns = items.reduce((sum, item) => sum + item.runs, 0);

  async function save(event: React.FormEvent) {
    event.preventDefault(); if (!draft) return;
    setBusyID("save"); setError("");
    try {
      const body = { name: draft.name, question: draft.question, expected_text: draft.expected_text };
      await api(draft.id ? `${base}/${draft.id}` : base, { method: draft.id ? "PUT" : "POST", body: JSON.stringify(body) });
      setDraft(null); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save test"); }
    finally { setBusyID(""); }
  }

  async function run(item: AgentTest) {
    setBusyID(item.id); setError("");
    try { const result = await api<RunResult>(`${base}/${item.id}/run`, { method: "POST" }); setResults((previous) => ({ ...previous, [item.id]: result })); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : `Could not run ${item.name}`); }
    finally { setBusyID(""); }
  }

  async function runAll() {
    setBusyAll(true); setError("");
    try {
      const suite = await api<SuiteRun>(`${base}/run-all`, { method: "POST" });
      setSuites((previous) => [suite, ...previous]);
      setExpanded(suite.id);
      setResults((previous) => {
        const next = { ...previous };
        for (const result of suite.results) {
          next[result.test_id] = {
            passed: result.passed,
            reply: result.reply,
            expected_text: result.expected_text,
            created_at: suite.created_at,
          };
        }
        return next;
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not run the suite");
    } finally {
      setBusyAll(false);
    }
  }

  async function remove(item: AgentTest) {
    if (!window.confirm(`Delete test “${item.name}” and its run history?`)) return;
    try { await api(`${base}/${item.id}`, { method: "DELETE" }); setItems((previous) => previous.filter((candidate) => candidate.id !== item.id)); setSelected(null); setResults((previous) => { const next = { ...previous }; delete next[item.id]; return next; }); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not delete test"); }
  }

  function inspect(item: AgentTest) { setSelected(item); }
  const selectedResult = selected ? results[selected.id] : undefined;

  return <div className="mx-auto max-w-[1100px] space-y-4">
    <PageHeader title="Tests" description="Run prompt checks against the agent’s current instructions and sources." actions={<Button variant="default" size="sm" onClick={() => { setError(""); setDraft({ name: "", question: "", expected_text: "" }); }} className="inline-flex items-center gap-1.5 rounded-lg bg-ink-900 px-3 py-1.5 text-[11px] text-white h-auto"><PlusIcon className="h-3.5 w-3.5" /> Create test</Button>} />
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="grid gap-3 sm:grid-cols-3"><Stat label="Latest pass rate" value={passRate} hint={latestSuite ? `last suite: ${latestSuite.passed}/${latestSuite.total} passed` : `${hasRun.length} tests with a result`} /><Stat label="Test cases" value={items.length.toLocaleString()} hint="stored for this agent" /><Stat label="Test runs" value={totalRuns.toLocaleString()} hint="saved run history" /></div>
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-200/80 px-4 py-3"><div className="flex items-center gap-2"><p className="text-sm font-medium">Test cases</p><Badge>{visible.length}</Badge></div><div className="flex items-center gap-2"><Input aria-label="Search tests" placeholder="Search tests" value={query} onChange={(event) => setQuery(event.target.value)} className="h-9 w-44" /><Button variant="outline" size="sm" onClick={() => void runAll()} disabled={busyAll || items.length === 0} className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 px-2.5 py-1.5 text-xs h-auto"><PlayIcon className="h-3 w-3" /> {busyAll ? "Running…" : "Run all"}</Button></div></div>
      <div className="flex flex-wrap gap-1 border-b border-ink-200/70 px-4 py-2">{(["all", "not_run", "passed", "failed"] as const).map((status) => <Button key={status} variant={filter === status ? "secondary" : "ghost"} size="sm" onClick={() => setFilter(status)} className="h-auto px-2 py-1 text-[10px]">{status === "all" ? "All statuses" : statusLabel[status]}</Button>)}</div>
      {loading ? <p className="p-4 text-sm text-ink-500">Loading test cases…</p> : visible.length === 0 ? <p className="p-8 text-center text-sm text-ink-500">{items.length ? "No tests match your search and filter." : "No tests yet. Create a check with a question and a phrase the agent should include."}</p> : <div className="overflow-x-auto"><Table className="min-w-[760px]"><TableHeader><TableRow className="text-xs text-ink-400"><TableHead className="px-4">Test</TableHead><TableHead>Status</TableHead><TableHead>Runs</TableHead><TableHead>Updated</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader><TableBody>
        {visible.map((item) => { const result = results[item.id]; const status = result ? result.passed ? "passed" : "failed" : item.last_status; return <TableRow key={item.id}><TableCell className="max-w-[430px] px-4"><p className="truncate text-sm font-medium">{item.name}</p><p className="mt-1 line-clamp-2 text-xs text-ink-500">{item.question}</p><p className="mt-1 text-[10px] text-ink-400">Expected phrase: “{item.expected_text}”</p>{result && <p className="mt-2 line-clamp-2 text-xs text-ink-600">Latest reply: {result.reply}</p>}</TableCell><TableCell><Badge tone={status === "passed" ? "success" : status === "failed" ? "warning" : "neutral"}>{status === "passed" && <CheckCircle className="h-3 w-3" />}{statusLabel[status]}</Badge></TableCell><TableCell className="text-xs text-ink-500">{item.runs}</TableCell><TableCell className="text-xs text-ink-400">{new Date(item.updated_at).toLocaleDateString()}</TableCell><TableCell><div className="flex justify-end gap-1"><Button variant="outline" size="sm" onClick={() => void run(item)} disabled={busyAll || busyID === item.id} className="h-auto px-2 py-1 text-[10px]">{busyID === item.id ? "Running…" : "Run"}</Button><Button variant="ghost" size="sm" onClick={() => inspect(item)} className="h-auto px-2 py-1 text-[10px]">View</Button><Button variant="ghost" size="sm" onClick={() => setDraft({ id: item.id, name: item.name, question: item.question, expected_text: item.expected_text })} className="h-auto px-2 py-1 text-[10px]">Edit</Button><Button variant="ghost" size="sm" onClick={() => void remove(item)} disabled={busyAll} className="h-auto px-2 py-1 text-[10px] text-red-700">Delete</Button></div></TableCell></TableRow>; })}
      </TableBody></Table></div>}
    </Card>
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-ink-200/80 px-4 py-3">
        <div className="flex items-center gap-2"><p className="text-sm font-medium">Run history</p><Badge>{suites.length}</Badge></div>
        <p className="text-[10px] text-ink-400">Suites keep the last 20 runs</p>
      </div>
      {suites.length === 0 ? (
        <p className="p-6 text-center text-sm text-ink-500">No suite runs yet. Click “Run all” to grade every test at once.</p>
      ) : (
        <ul className="divide-y divide-ink-100">
          {suites.map((suite) => {
            const failed = suite.total - suite.passed;
            const open = expanded === suite.id;
            return (
              <li key={suite.id}>
                <Button
                  variant="ghost"
                  onClick={() => setExpanded(open ? undefined : suite.id)}
                  className="flex h-auto w-full items-center justify-between gap-3 rounded-none px-4 py-3 text-left font-normal hover:bg-ink-50/60"
                >
                  <span className="flex items-center gap-2">
                    <Badge tone={failed === 0 ? "success" : suite.passed === 0 ? "danger" : "warning"}>
                      {suite.passed} / {suite.total} passed
                    </Badge>
                    <span className="text-[11px] text-ink-500">{new Date(suite.created_at).toLocaleString()}</span>
                    {failed > 0 && <span className="text-[10px] text-ink-400">{failed} failed</span>}
                  </span>
                  <span className="text-[10px] text-ink-400">{open ? "Hide details" : "View details"}</span>
                </Button>
                {open && (
                  <ul className="space-y-1.5 bg-[#FCFCFA] px-4 py-3">
                    {suite.results.map((result) => (
                      <li key={`${suite.id}-${result.test_id}`} className="rounded-lg border border-ink-100 bg-white p-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={result.passed ? "success" : "danger"}>
                            {result.passed ? <CheckCircle className="h-3 w-3" /> : null}
                            {result.passed ? "Passed" : "Failed"}
                          </Badge>
                          <span className="text-[11.5px] font-medium">{result.name}</span>
                          <span className="text-[10px] text-ink-400">Expected “{result.expected_text}”</span>
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-[10.5px] leading-relaxed text-ink-500">{result.reply}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>

    <Card className="flex items-start gap-3 p-4"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"><FlaskIcon className="h-4 w-4" /></span><div><p className="text-sm font-medium">How a check is graded</p><p className="mt-1 text-xs leading-relaxed text-ink-500">A run asks the configured model using the agent’s current instructions, active procedures, and matching sources. It passes when the response contains your expected phrase, ignoring case. This is a literal phrase check, not a semantic judge or action execution.</p></div></Card>

    <Panel open={!!draft} onOpenChange={(open) => { if (!open && !busyID) setDraft(null); }}><PanelContent><PanelHeader><PanelTitle>{draft?.id ? "Edit test" : "Create test"}</PanelTitle><PanelDescription>Choose a customer question and a phrase that a correct response should contain.</PanelDescription></PanelHeader>{draft && <form onSubmit={save} className="space-y-3"><Label className="block space-y-1 text-sm">Test name<Input required maxLength={160} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Label><Label className="block space-y-1 text-sm">Customer question<Textarea required maxLength={4000} rows={3} value={draft.question} onChange={(event) => setDraft({ ...draft, question: event.target.value })} /></Label><Label className="block space-y-1 text-sm">Expected phrase<Input required maxLength={500} value={draft.expected_text} onChange={(event) => setDraft({ ...draft, expected_text: event.target.value })} /><span className="text-xs text-ink-400">The reply must contain this phrase; matching ignores letter case.</span></Label>{error && <p role="alert" className="text-sm text-red-700">{error}</p>}<Button type="submit" disabled={busyID === "save" || !draft.name.trim() || !draft.question.trim() || !draft.expected_text.trim()} className="bg-ink-900 text-white">{busyID === "save" ? "Saving…" : "Save test"}</Button></form>}</PanelContent></Panel>
    <Panel open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }}><PanelContent><PanelHeader><PanelTitle>{selected?.name}</PanelTitle><PanelDescription>Test question and latest stored response.</PanelDescription></PanelHeader>{selected && <div className="space-y-3 text-sm"><div><p className="font-medium">Question</p><p className="mt-1 whitespace-pre-wrap text-ink-600">{selected.question}</p></div><div><p className="font-medium">Expected phrase</p><p className="mt-1 text-ink-600">{selected.expected_text}</p></div><div><p className="font-medium">Latest response</p><p className="mt-1 max-h-[35vh] overflow-y-auto whitespace-pre-wrap rounded-lg bg-ink-50 p-3 text-ink-600">{selectedResult?.reply || selected.last_reply || "No run yet."}</p></div><p className="text-xs text-ink-400">{selectedResult ? new Date(selectedResult.created_at).toLocaleString() : `${selected.runs} saved run${selected.runs === 1 ? "" : "s"}`}</p></div>}</PanelContent></Panel>
  </div>;
}
