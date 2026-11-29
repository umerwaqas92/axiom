"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { api } from "./api";
import { useAuth } from "./auth";

export type Agent = {
  id: string;
  workspace_id: string;
  name: string;
  role: string;
  status: "live" | "draft";
  created_at: string;
  credits: number;
  conversations: number;
};

type AgentsState = {
  agents: Agent[];
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  create: (input: { name: string; role?: string }) => Promise<Agent>;
};

const AgentsContext = createContext<AgentsState | null>(null);

export function AgentsProvider({ children }: { children: React.ReactNode }) {
  const { workspace } = useAuth();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadedWorkspace, setLoadedWorkspace] = useState<string | null>(null);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!workspace) return;
    const workspaceID = workspace.id;
    setLoading(true);
    try {
      const res = await api<{ agents: Agent[] }>(
        `/v1/workspaces/${workspace.id}/agents`
      );
      setAgents(res.agents ?? []);
      setLoadedWorkspace(workspaceID);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load agents");
    } finally {
      setLoading(false);
    }
  }, [workspace?.id]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const create = useCallback(
    async (input: { name: string; role?: string }) => {
      if (!workspace) throw new Error("No workspace selected");
      const agent = await api<Agent>(`/v1/workspaces/${workspace.id}/agents`, {
        method: "POST",
        body: JSON.stringify(input),
      });
      await refresh();
      return agent;
    },
    [workspace, refresh]
  );

  const value = useMemo(
    () => ({
      agents: workspace && loadedWorkspace === workspace.id ? agents : [],
      loading: !workspace || loadedWorkspace !== workspace.id || loading,
      error,
      refresh,
      create,
    }),
    [agents, loading, error, refresh, create, workspace, loadedWorkspace]
  );

  return <AgentsContext.Provider value={value}>{children}</AgentsContext.Provider>;
}

export function useAgents() {
  const ctx = useContext(AgentsContext);
  if (!ctx) throw new Error("useAgents must be used inside AgentsProvider");
  return ctx;
}
