import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { DemoForm } from "@/components/demo-form";

export const metadata: Metadata = {
  title: "Book a demo — Axiom",
  description: "See Axiom build an agent on your own knowledge in a 20-minute call.",
};

export default function DemoPage() {
  return (
    <AuthShell
      eyebrow="Book a demo"
      asideTitle="Bring one source. Leave with *a working agent.*"
      asideBody="No slide deck. We connect a real page, test a few scenarios, and show you exactly what your team would see."
    >
      <DemoForm />
    </AuthShell>
  );
}
