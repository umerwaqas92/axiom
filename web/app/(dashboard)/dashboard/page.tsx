"use client";

import Link from "next/link";
import { useState } from "react";
import { DotsIcon, PlusIcon } from "@/components/dashboard/icons";
import { ArrowRight } from "@/components/icons";
import { AgentDialog } from "@/components/dashboard/agent-dialog";
import { Button } from "@/components/ui/button";
import { useAgents } from "@/lib/agents";
import { useAuth } from "@/lib/auth";
import { Badge, Card, Meter, PageHeader, cn } from "@/components/dashboard/ui";

export default function AgentsPage() {
  const { workspace } = useAuth();
  const { agents, loading, error } = useAgents();

  const [open, setOpen] = useState(false);

  return (
    <div className="mx-auto max-w-[1100px] space-y-5">
      <PageHeader
        title="Agents"
        description="One agent per job. Shared knowledge, separate channels."
        actions={
          <Button onClick={() => setOpen(true)} size="sm" className="h-9 px-3">
            <PlusIcon className="h-3.5 w-3.5" /> New AI agent
          </Button>
        }
      />

      <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-6">
          <div>
            <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400">
              Plan credits
            </p>
            <p className="mt-1 text-[15px] font-semibold">0 / 50</p>
          </div>
          <div className="hidden h-8 w-px bg-ink-200/80 sm:block" />
          <div className="hidden flex-1 sm:block">
            <div className="flex items-center justify-between text-[10px] text-ink-400">
              <span>{workspace?.name ?? "Free plan"}</span>
              <span>Resets Dec 1</span>
            </div>
            <Meter value={6} className="mt-1.5" />
          </div>
          <div className="hidden h-8 w-px bg-ink-200/80 md:block" />
          <div className="hidden md:block">
            <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400">Agents</p>
            <p className="mt-1 text-[15px] font-semibold">{agents.length}</p>
          </div>
        </div>
        <Button asChild variant="outline" size="sm" className="h-9 shrink-0 px-3">
          <Link href="#">
            Upgrade plan <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </Card>

      {error && (
        <Card className="border-red-200 bg-red-50/60 p-3 text-[11.5px] text-red-700">
          {error}
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {loading &&
          [0, 1, 2].map((i) => (
            <Card key={i} className="h-[240px] animate-pulse bg-white/60 p-4">
              <div className="h-9 w-9 rounded-xl bg-ink-100" />
            </Card>
          ))}

        {!loading &&
          agents.map((agent) => {
            const live = agent.status === "live";
            return (
              <Card key={agent.id} className="flex h-full flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-white">
                      <span className="text-[13px] font-semibold">
                        {agent.name.charAt(0).toUpperCase()}
                      </span>
                    </span>
                    <div>
                      <Link
                        href={`/dashboard/${agent.id}/playground`}
                        className="text-[13.5px] font-semibold hover:underline"
                      >
                        {agent.name}
                      </Link>
                      <p className="text-[10px] text-ink-400">{agent.role}</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 rounded-md text-ink-300 hover:bg-ink-100 hover:text-ink-600"
                    aria-label="Agent options"
                  >
                    <DotsIcon className="h-4 w-4" />
                  </Button>
                </div>

                <div className="mt-3 flex items-center gap-1.5">
                  <Badge tone={live ? "success" : "warning"}>
                    <span
                      className={cn(
                        "h-1 w-1 rounded-full",
                        live ? "bg-emerald-500" : "bg-amber-500"
                      )}
                    />
                    {live ? "Live" : "Draft"}
                  </Badge>
                  <span className="text-[9.5px] text-ink-400">
                    Created{" "}
                    {new Date(agent.created_at).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-ink-200/70 bg-[#FCFCFA] p-2.5">
                    <p className="text-[9px] uppercase tracking-[0.1em] text-ink-400">
                      Resolution
                    </p>
                    <p className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em]">—</p>
                  </div>
                  <div className="rounded-lg border border-ink-200/70 bg-[#FCFCFA] p-2.5">
                    <p className="text-[9px] uppercase tracking-[0.1em] text-ink-400">
                      Conversations
                    </p>
                    <p className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em]">0</p>
                  </div>
                </div>

                <div className="mt-auto flex items-center justify-between border-t border-ink-200/70 pt-3">
                  <Link
                    href={`/dashboard/${agent.id}/playground`}
                    className="text-[11px] font-medium text-ink-700 hover:text-ink-900"
                  >
                    Open agent →
                  </Link>
                  <span className="text-[10px] text-ink-400">Draft config</span>
                </div>
              </Card>
            );
          })}

        {!loading && agents.length === 0 && (
          <Button
            variant="outline"
            onClick={() => setOpen(true)}
            className="flex min-h-[240px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-dashed border-ink-300 bg-white/40 p-4 text-center hover:border-ink-400 hover:bg-white"
          >
            <span className="grid h-9 w-9 place-items-center rounded-full border border-ink-200 bg-white text-ink-500">
              <PlusIcon className="h-4 w-4" />
            </span>
            <span className="text-[12px] font-medium text-ink-700">Create an agent</span>
            <span className="max-w-[180px] text-[10.5px] leading-relaxed text-ink-400">
              Start from a template or a blank agent.
            </span>
          </Button>
        )}
      </div>

      <AgentDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}
