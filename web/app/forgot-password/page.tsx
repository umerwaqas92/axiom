import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { ForgotForm } from "@/components/forgot-form";

export const metadata: Metadata = {
  title: "Reset password — Axiom",
  description: "Reset the password for your Axiom workspace.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="Account recovery"
      asideTitle="Back to your workspace, *without the guesswork.*"
      asideBody="Reset links are single-use and expire in 30 minutes. If you use SSO, sign in through your identity provider instead."
    >
      <ForgotForm />
    </AuthShell>
  );
}
