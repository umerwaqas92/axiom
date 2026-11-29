import Link from "next/link";
import { ArrowRight, LogoMark } from "@/components/icons";

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-paper">
      <div className="pointer-events-none absolute inset-0 grid-lines opacity-60 mask-fade-b" />
      <div className="container-x relative flex h-20 items-center">
        <Link href="/" aria-label="Axiom home">
          <LogoMark />
        </Link>
      </div>

      <div className="container-x relative flex flex-1 items-center justify-center pb-20">
        <div className="max-w-[480px] text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-400">
            404 — not found
          </p>
          <h1 className="mt-4 text-[40px] font-semibold leading-[1.05] tracking-[-0.04em] sm:text-[52px]">
            This page took{" "}
            <span className="font-display font-normal italic text-ink-400">
              a wrong turn.
            </span>
          </h1>
          <p className="mt-4 text-[14px] leading-relaxed text-ink-500">
            The link may be old, or the page may have moved. Your agent is still online.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-2 sm:flex-row">
            <Link href="/" className="btn-primary w-full sm:w-auto">
              Back to home <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/login" className="btn-secondary w-full sm:w-auto">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
