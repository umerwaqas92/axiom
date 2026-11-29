"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Badge, Card, PageHeader, Stat } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { DownloadIcon } from "@/components/dashboard/icons";

type SourceUsage = { name: string; citations: number };
type Analytics = {
  days: number; total: number; open: number; resolved: number; escalated: number;
  messages: number; web: number; playground: number;
  feedback_up: number; feedback_down: number;
  with_sources: number; without_sources: number;
  sources: SourceUsage[];
  daily: { day: string; count: number }[];
};
const empty: Analytics = {
  days: 30, total: 0, open: 0, resolved: 0, escalated: 0, messages: 0, web: 0, playground: 0,
  feedback_up: 0, feedback_down: 0, with_sources: 0, without_sources: 0, sources: [], daily: [],
};

export default function AnalyticsPage() {
  const { workspace } = useAuth();
  const { agent } = useParams<{ agent: string }>();
  const base = workspace ? `/v1/workspaces/${workspace.id}/agents/${agent}/analytics` : "";
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Analytics>(empty);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!base) return;
    let mounted = true;
    setLoading(true);
    api<Analytics>(`${base}?days=${days}`)
      .then((result) => { if (mounted) { setData(result); setError(""); } })
      .catch((err) => { if (mounted) setError(err instanceof Error ? err.message : "Could not load analytics"); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [base, days]);

  const max = Math.max(1, ...data.daily.map((item) => item.count));
  const resolutionRate = data.total ? `${Math.round(data.resolved / data.total * 100)}%` : "—";
  const escalationRate = data.total ? `${Math.round(data.escalated / data.total * 100)}%` : "—";
  const channels = useMemo(() => [
    { name: "Web chat", count: data.web },
    { name: "Playground", count: data.playground },
  ], [data.playground, data.web]);
  const feedbackTotal = data.feedback_up + data.feedback_down;
  const positiveRate = feedbackTotal ? Math.round((data.feedback_up / feedbackTotal) * 100) : 0;
  const groundedRate = data.with_sources + data.without_sources
    ? Math.round((data.with_sources / (data.with_sources + data.without_sources)) * 100)
    : 0;
  const maxCitations = Math.max(1, ...data.sources.map((source) => source.citations));

  function exportCSV() {
    const rows = [["Date", "Conversations"], ...data.daily.map((item) => [item.day, String(item.count)])];
    const csv = rows.map((row) => row.map((value) => `"${value.replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a"); link.href = url; link.download = `agent-analytics-${days}d.csv`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  return <div className="mx-auto max-w-[1150px] space-y-4">
    <PageHeader title="Analytics" description="Conversation volume and status for this agent." actions={<>
      <div className="flex rounded-lg border border-ink-200 bg-white p-0.5">{[7, 30, 90].map((range) => <Button key={range} variant={days === range ? "default" : "ghost"} size="sm" onClick={() => setDays(range)} className={`h-auto rounded-md px-2.5 py-1 text-[10px] font-medium ${days === range ? "bg-ink-900 text-white" : "text-ink-500"}`}>{range}d</Button>)}</div>
      <Button variant="outline" size="sm" onClick={exportCSV} disabled={!data.daily.length} className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[10.5px] font-medium text-ink-600 h-auto"><DownloadIcon className="h-3 w-3" /> Export CSV</Button>
    </>} />
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="Conversations" value={loading ? "…" : data.total.toLocaleString()} hint={`last ${days} days`} />
      <Stat label="Resolution rate" value={loading ? "…" : resolutionRate} hint={`${data.resolved} resolved`} />
      <Stat label="Escalation rate" value={loading ? "…" : escalationRate} hint={`${data.escalated} escalated`} />
      <Stat label="Messages" value={loading ? "…" : data.messages.toLocaleString()} hint="saved transcript turns" />
    </div>

    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <Card className="p-4">
        <div className="flex items-center justify-between"><div><p className="text-sm font-medium">Conversations by day</p><p className="text-xs text-ink-400">UTC calendar days · last {days} days</p></div><Badge tone="accent">{data.total.toLocaleString()} total</Badge></div>
        {loading ? <p className="py-12 text-center text-sm text-ink-400">Loading analytics…</p> : data.total === 0 ? <p className="py-12 text-center text-sm text-ink-500">No conversations in this period yet.</p> : <div className="mt-5 overflow-x-auto"><div className="flex h-[180px] min-w-full items-end gap-1" style={{ minWidth: days > 30 ? `${days * 9}px` : undefined }}>
          {data.daily.map((item, index) => <div key={item.day} className="group flex min-w-0 flex-1 flex-col items-center justify-end gap-1.5" title={`${item.day}: ${item.count} conversations`}><span className="text-[8px] text-ink-400 opacity-0 group-hover:opacity-100">{item.count}</span><div className="w-full min-w-[3px] rounded-t-sm bg-ink-300 transition group-hover:bg-ink-900" style={{ height: `${Math.max(item.count ? 3 : 1, item.count / max * 125)}px` }} /><span className="whitespace-nowrap text-[8px] text-ink-400">{index === 0 || index === data.daily.length - 1 || index % Math.ceil(days / 7) === 0 ? new Date(`${item.day}T00:00:00Z`).toLocaleDateString(undefined, { month: "numeric", day: "numeric", timeZone: "UTC" }) : ""}</span></div>)}
        </div></div>}
      </Card>
      <Card className="p-4">
        <p className="text-sm font-medium">Conversation status</p><p className="text-xs text-ink-400">Current status for chats started in this period</p>
        <div className="mt-4 space-y-3">{([ ["Open", data.open, "bg-sky-500"], ["Resolved", data.resolved, "bg-emerald-500"], ["Escalated", data.escalated, "bg-amber-500"] ] as [string, number, string][]).map(([label, count, color]) => <div key={label}><div className="flex justify-between text-xs"><span className="text-ink-600">{label}</span><span className="font-medium">{count}</span></div><div className="mt-1 h-2 overflow-hidden rounded-full bg-ink-100"><div className={`h-full ${color}`} style={{ width: `${data.total ? count / data.total * 100 : 0}%` }} /></div></div>)}</div>
        <div className="mt-5 border-t border-ink-200 pt-4"><p className="text-xs font-medium">Channels</p><div className="mt-2 space-y-2">{channels.map((channel) => <div key={channel.name} className="flex justify-between text-xs"><span className="text-ink-500">{channel.name}</span><span className="font-medium">{channel.count}</span></div>)}</div></div>
      </Card>
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      <Stat label="Positive feedback" value={loading ? "…" : feedbackTotal ? `${positiveRate}%` : "—"} hint={`${data.feedback_up} up · ${data.feedback_down} down`} />
      <Stat label="Grounded answers" value={loading ? "…" : `${groundedRate}%`} hint={`${data.with_sources} with sources · ${data.without_sources} without`} />
      <Stat label="Feedback collected" value={loading ? "…" : feedbackTotal.toLocaleString()} hint="thumbs up + down" />
    </div>

    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div><p className="text-sm font-medium">Feedback</p><p className="text-xs text-ink-400">Thumbs on assistant replies</p></div>
          <Badge tone={positiveRate >= 70 ? "success" : feedbackTotal ? "warning" : "neutral"}>{feedbackTotal ? `${positiveRate}% positive` : "No feedback"}</Badge>
        </div>
        <div className="mt-4 space-y-3">
          {([["Helpful", data.feedback_up, "bg-emerald-500"], ["Not helpful", data.feedback_down, "bg-red-400"]] as [string, number, string][]).map(([label, count, color]) => (
            <div key={label}>
              <div className="flex justify-between text-xs"><span className="text-ink-600">{label}</span><span className="font-medium">{count}</span></div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink-100"><div className={`h-full ${color}`} style={{ width: `${feedbackTotal ? (count / feedbackTotal) * 100 : 0}%` }} /></div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[10.5px] leading-relaxed text-ink-400">Visitors rate replies in the playground and public widget. Low-rated questions also appear under Suggestions.</p>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div><p className="text-sm font-medium">Most cited sources</p><p className="text-xs text-ink-400">Which sources grounded replies</p></div>
          <Badge>{data.sources.length}</Badge>
        </div>
        {data.sources.length === 0 ? (
          <p className="py-8 text-center text-xs text-ink-400">No citations in this period yet.</p>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {data.sources.map((source) => (
              <li key={source.name}>
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="truncate text-ink-600" title={source.name}>{source.name}</span>
                  <span className="shrink-0 font-medium">{source.citations}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-100"><div className="h-full bg-ink-400" style={{ width: `${(source.citations / maxCitations) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>

    <p className="text-xs text-ink-400">Metrics reflect chats stored by the playground and public web chat. Feedback comes from reply thumbs, and citations come from the sources attached to each assistant reply.</p>
  </div>;
}
