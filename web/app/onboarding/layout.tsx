import type { Metadata } from "next";

import { AuthProvider } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Set up your agent — Axiom",
  description: "Train, shape, and deploy your first Axiom agent.",
};

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
