"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { api } from "./api";

export type User = {
  id: string;
  email: string;
  name: string;
  created_at: string;
};

export type Workspace = {
  id: string;
  name: string;
  slug: string;
  plan: string;
  role: string;
};

type Me = { user: User; workspaces: Workspace[] };

type AuthState = {
  user: User | null;
  workspaces: Workspace[];
  workspace: Workspace | null;
  selectWorkspace: (id: string) => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);
const WORKSPACE_KEY = "axiom.workspace";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const me = await api<Me>("/v1/auth/me");
        if (cancelled) return;
        setUser(me.user);
        setWorkspaces(me.workspaces);

        const saved =
          typeof window !== "undefined"
            ? window.localStorage.getItem(WORKSPACE_KEY)
            : null;
        const initial = me.workspaces.find((w) => w.id === saved) ?? me.workspaces[0];
        setWorkspaceId(initial?.id ?? null);
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  const selectWorkspace = useCallback((id: string) => {
    setWorkspaceId(id);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(WORKSPACE_KEY, id);
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api("/v1/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      setWorkspaces([]);
      setWorkspaceId(null);
      router.replace("/login");
    }
  }, [router]);

  const workspace = useMemo(
    () => workspaces.find((w) => w.id === workspaceId) ?? workspaces[0] ?? null,
    [workspaces, workspaceId]
  );

  const value = useMemo(
    () => ({ user, workspaces, workspace, selectWorkspace, signOut }),
    [user, workspaces, workspace, selectWorkspace, signOut]
  );

  if (loading || !user) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper">
        <div className="flex items-center gap-2 text-[12px] text-ink-400">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink-200 border-t-ink-900" />
          Loading workspace…
        </div>
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export function initials(name: string, email: string) {
  const source = name.trim() || email.split("@")[0] || "?";
  return source
    .split(/[\s._-]+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
