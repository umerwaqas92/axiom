import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";

export const metadata: Metadata = {
  title: "Start free — Axiom",
  description: "Create your Axiom workspace and launch your first AI agent.",
};

export default function SignupPage() {
  return (
    <AuthShell
      eyebrow="Start free"
      asideTitle="Your first resolution is *minutes away.*"
      asideBody="Connect one source, publish the agent, and watch it resolve real questions before the day ends."
    >
      <AuthForm mode="signup" />
    </AuthShell>
  );
}
