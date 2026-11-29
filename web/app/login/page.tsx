import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";

export const metadata: Metadata = {
  title: "Sign in — Axiom",
  description: "Sign in to your Axiom workspace.",
};

export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="Welcome back"
      asideTitle="Calmer support starts with *one good conversation.*"
      asideBody="Your agent resolves the routine work, your team handles the rest, and every handoff arrives with the full story."
    >
      <AuthForm mode="login" />
    </AuthShell>
  );
}
