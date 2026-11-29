"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { Card, PageHeader } from "@/components/dashboard/ui";

type Version = { version: number; instructions: string; guardrails: string; temperature: number; published_at: string };

export default function VersionHistory() {
  const { workspace } = useAuth();
  const { agent } = useParams<{ agent: string }>();
  const [versions, setVersions] = useState<Version[]>([]);
  const [status, setStatus] = useState("Loading versions…");
  useEffect(() => {
    if (!workspace) return;
    const controller = new AbortController();
    api<{versions: Version[]}>(`/v1/workspaces/${workspace.id}/agents/${agent}/versions`, {signal: controller.signal})
      .then(({versions}) => {
        setVersions(versions);
        setStatus(versions.length ? "" : "No published versions yet.");
      })
      .catch((error) => { if (!controller.signal.aborted) setStatus(error.message); });
    return () => controller.abort();
  }, [agent, workspace]);
  return <div className="mx-auto max-w-[900px] space-y-4">
    <PageHeader title="Version history" description="Review the instructions saved with each publication." />
    {status && <p role="status">{status}</p>}
    {versions.map((item) => <Card key={item.version} className="p-4"><details>
      <summary>Version {item.version} · {new Date(item.published_at).toLocaleString()}</summary>
      <h2 className="mt-4 font-medium">Instructions</h2><p className="whitespace-pre-wrap">{item.instructions}</p>
      <h2 className="mt-4 font-medium">Guardrails</h2><p className="whitespace-pre-wrap">{item.guardrails}</p>
      <p className="mt-4">Temperature {item.temperature}</p>
    </details></Card>)}
  </div>;
}
