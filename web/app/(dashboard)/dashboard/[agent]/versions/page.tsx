"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import { Card, PageHeader } from "@/components/dashboard/ui";
import { Badge } from "@/components/dashboard/ui";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type Version = {
  version: number;
  instructions: string;
  guardrails: string;
  temperature: number;
  published_at: string;
};

export default function VersionHistory() {
  const { workspace } = useAuth();
  const { agent } = useParams<{ agent: string }>();
  const [versions, setVersions] = useState<Version[]>([]);
  const [status, setStatus] = useState("Loading versions…");

  useEffect(() => {
    if (!workspace) return;
    const controller = new AbortController();
    api<{ versions: Version[] }>(
      `/v1/workspaces/${workspace.id}/agents/${agent}/versions`,
      { signal: controller.signal }
    )
      .then(({ versions }) => {
        setVersions(versions);
        setStatus(versions.length ? "" : "No published versions yet.");
      })
      .catch((error) => {
        if (!controller.signal.aborted) setStatus(error.message);
      });
    return () => controller.abort();
  }, [agent, workspace]);

  return (
    <div className="mx-auto max-w-[900px] space-y-4">
      <PageHeader
        title="Version history"
        description="Review the instructions saved with each publication."
      />

      {status && (
        <p role="status" className="text-[11.5px] text-ink-500">
          {status}
        </p>
      )}

      {versions.length > 0 && (
        <Card className="overflow-hidden">
          <Accordion type="multiple" className="divide-y divide-ink-200/60">
            {versions.map((item) => (
              <AccordionItem key={item.version} value={String(item.version)} className="border-0 px-4">
                <AccordionTrigger className="hover:no-underline">
                  <span className="flex items-center gap-2 text-[12px] font-medium">
                    Version {item.version}
                    <Badge tone="success">Published</Badge>
                  </span>
                  <span className="ml-auto mr-3 text-[10px] text-ink-400">
                    {new Date(item.published_at).toLocaleString()}
                  </span>
                </AccordionTrigger>
                <AccordionContent className="space-y-3 pb-4">
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-ink-400">
                      Instructions
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-[11.5px] leading-relaxed text-ink-700">
                      {item.instructions || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-ink-400">
                      Guardrails
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-[11.5px] leading-relaxed text-ink-700">
                      {item.guardrails || "—"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-ink-500">
                    <span className="font-medium text-ink-700">Temperature</span>
                    <Badge>{item.temperature.toFixed(1)}</Badge>
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Card>
      )}
    </div>
  );
}
