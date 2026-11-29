"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, BookOpen, Database, Thermometer } from "lucide-react";

import { Card } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type Overview = { instructions: string; count: number; bytes: number; temperature: number };

export function PlaygroundOverview({ agent }: { agent: string }) {
  const { workspace } = useAuth();
  const [data, setData] = useState<Overview>();
  const [error, setError] = useState("");
  const workspaceID = workspace?.id;

  useEffect(() => {
    if (!workspaceID) return;
    let active = true;
    const path = `/v1/workspaces/${workspaceID}/agents/${agent}`;
    setData(undefined);
    setError("");
    Promise.all([
      api<{ instructions: string; temperature: number }>(path + "/instructions"),
      api<{ sources: { bytes: number }[] }>(path + "/sources"),
    ])
      .then(([config, result]) => {
        if (active) {
          setData({
            ...config,
            count: result.sources.length,
            bytes: result.sources.reduce((sum, row) => sum + row.bytes, 0),
          });
        }
      })
      .catch((reason) => {
        if (active) setError(reason.message);
      });
    return () => {
      active = false;
    };
  }, [workspaceID, agent]);

  return (
    <Card className="h-fit space-y-4 p-4">
      <div>
        <h2 className="text-[12px] font-medium">Agent configuration</h2>
        <p className="mt-0.5 text-[10px] text-ink-400">
          What the agent reads before it answers.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[10.5px] text-red-700">
          {error}
        </p>
      )}

      {!data && !error && (
        <div className="space-y-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-10 w-full" />
        </div>
      )}

      {data && (
        <>
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-ink-400">
                <BookOpen className="h-3 w-3" /> Instructions
              </span>
              <Button asChild variant="ghost" size="sm" className="h-6 gap-0.5 px-1.5 text-[10px]">
                <Link href={`/dashboard/${agent}/instructions`}>
                  Edit <ArrowUpRight className="h-3 w-3" />
                </Link>
              </Button>
            </div>
            <div className="max-h-[132px] overflow-y-auto rounded-lg border border-ink-200/70 bg-[#FCFCFA] p-2.5">
              <p className="whitespace-pre-wrap text-[10.5px] leading-relaxed text-ink-600">
                {data.instructions || "No base instructions saved yet."}
              </p>
            </div>
            <p className="flex items-center gap-1 text-[9.5px] text-ink-400">
              <Thermometer className="h-3 w-3" /> Temperature {data.temperature.toFixed(1)}
            </p>
          </section>

          <section className="space-y-2 border-t border-ink-200/70 pt-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-ink-400">
                <Database className="h-3 w-3" /> Data sources
              </span>
              <Button asChild variant="ghost" size="sm" className="h-6 gap-0.5 px-1.5 text-[10px]">
                <Link href={`/dashboard/${agent}/sources`}>
                  Manage <ArrowUpRight className="h-3 w-3" />
                </Link>
              </Button>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="text-[20px] font-semibold leading-none tracking-[-0.03em]">{data.count}</p>
              <p className="text-[10px] text-ink-400">
                saved · {data.bytes.toLocaleString()} bytes
              </p>
            </div>
            {data.count === 0 && (
              <p className="text-[9.5px] leading-relaxed text-ink-400">
                Replies rely on instructions only until you add sources.
              </p>
            )}
          </section>
        </>
      )}
    </Card>
  );
}
