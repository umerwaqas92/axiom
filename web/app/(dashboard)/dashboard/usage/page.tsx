"use client";

import { useEffect, useState } from "react";
import { Card, PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type Usage = {
  from: string;
  through: string;
  agents: { agent: string; name: string; credits: number; conversations: number }[];
};

export default function UsagePage() {
  const { workspace } = useAuth();
  const [period, setPeriod] = useState("month");
  const [result, setResult] = useState<{ path: string; data: Usage }>();
  const [failure, setFailure] = useState<{ path: string; message: string }>();
  const path = workspace ? `/v1/workspaces/${workspace.id}/usage?period=${period}` : "";
  useEffect(() => {
    if (!path) return;
    let active = true;
    setFailure(undefined);
    api<Usage>(path).then((data) => {
      if (active) setResult({ path, data });
    }).catch((error) => {
      if (active) setFailure({ path, message: error.message });
    });
    return () => { active = false; };
  }, [path]);
  const report = result?.path === path ? result.data : undefined;
  function exportReport() {
    if (!report) return;
    const rows = [["Agent", "Credits", "Conversations"], ...report.agents.map((row) => [row.name, row.credits, row.conversations])];
    const csv = rows.map((row) => row.map((value) => {
      const safe = typeof value === "string" && /^[=+@\-\t\r]/.test(value) ? "'" + value : String(value);
      return '"' + safe.replaceAll('"', '""') + '"';
    }).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `usage-${report.from}-${report.through}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <div className="mx-auto max-w-[1000px] space-y-4">
    <PageHeader title="Usage" description="Credit ledger activity for your workspace." actions={<>
      {[["month","This month"],["previous","Last month"],["90d","90d"]].map(([key,label]) => <Button key={key} aria-pressed={period === key} size="sm" variant={key === period ? "default" : "outline"} onClick={() => setPeriod(key)}>{label}</Button>)}
      <Button size="sm" variant="outline" disabled={!report} onClick={exportReport}>Export CSV</Button>
    </>} />
    {failure?.path === path ? <p role="alert">{failure.message}</p> : !report ? <p>Loading usage…</p> : <Card className="space-y-4 p-4">
      <h2 className="font-medium">Credits per agent</h2>
      <p className="text-sm">{report.from} through {report.through} UTC · {report.agents.reduce((sum, row) => sum + row.credits, 0)} credits</p>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Agent</TableHead>
            <TableHead>Credits</TableHead>
            <TableHead>Conversations</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {report.agents.map((row) => (
            <TableRow key={row.agent}>
              <TableCell className="py-2">{row.name}</TableCell>
              <TableCell>{row.credits}</TableCell>
              <TableCell>{row.conversations}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {!report.agents.length && <p>No agents or usage in this period.</p>}
    </Card>}
  </div>;
}
