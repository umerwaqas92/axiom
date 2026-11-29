import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/shell";
import { AgentsProvider } from "@/lib/agents";
import { AuthProvider } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Dashboard — Axiom",
  description: "Build, deploy, and improve your AI agents.",
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AgentsProvider>
        <DashboardShell>{children}</DashboardShell>
      </AgentsProvider>
    </AuthProvider>
  );
}
