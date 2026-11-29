import Link from "next/link";
import { ArrowLeft, Check, LogoMark } from "./icons";

type AuthShellProps = {
  children: React.ReactNode;
  asideTitle: string;
  asideBody: string;
  eyebrow: string;
};

export function AuthShell({ children, asideTitle, asideBody, eyebrow }: AuthShellProps) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      {/* Form column */}
      <div className="flex min-h-screen flex-col bg-paper px-5 py-6 sm:px-10 sm:py-8">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Axiom home">
            <LogoMark />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-500 transition hover:text-ink-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to site
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px]">{children}</div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-ink-400">
          <span>© {new Date().getFullYear()} Axiom Labs, Inc.</span>
          <div className="flex items-center gap-4">
            <Link href="#" className="hover:text-ink-700">Privacy</Link>
            <Link href="#" className="hover:text-ink-700">Terms</Link>
            <Link href="#" className="hover:text-ink-700">DPA</Link>
          </div>
        </div>
      </div>

      {/* Aside column */}
      <aside className="relative hidden overflow-hidden bg-ink-900 p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0 opacity-[0.08]">
          <div className="absolute inset-0 grid-lines" />
        </div>
        <div className="pointer-events-none absolute -right-32 top-10 h-[460px] w-[460px] rounded-full bg-[radial-gradient(closest-side,rgba(47,91,255,0.42),transparent)]" />
        <div className="pointer-events-none absolute -bottom-40 -left-20 h-[380px] w-[380px] rounded-full bg-[radial-gradient(closest-side,rgba(139,92,246,0.22),transparent)]" />

        <div className="relative">
          <p className="inline-flex items-center gap-2 text-[10.5px] font-medium uppercase tracking-[0.18em] text-white/40">
            <span className="h-1 w-1 rounded-full bg-emerald-400" /> {eyebrow}
          </p>
          <h2 className="mt-5 max-w-[440px] text-balance text-[34px] font-semibold leading-[1.05] tracking-[-0.03em]">
            {asideTitle.split("*").map((part, i) =>
              i % 2 === 1 ? (
                <span key={i} className="font-display font-normal italic text-white/55">
                  {part}
                </span>
              ) : (
                <span key={i}>{part}</span>
              )
            )}
          </h2>
          <p className="mt-4 max-w-[400px] text-[13.5px] leading-relaxed text-white/45">
            {asideBody}
          </p>
        </div>

        {/* Mini resolution card */}
        <div className="relative my-10 max-w-[400px] rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-white/10 text-[9px] font-semibold">
                A
              </span>
              <div>
                <p className="text-[11px] font-medium">Axiom support</p>
                <p className="text-[9px] text-white/35">Resolving order #10482</p>
              </div>
            </div>
            <span className="flex items-center gap-1 text-[9px] text-emerald-400">
              <span className="h-1 w-1 rounded-full bg-emerald-400" /> Live
            </span>
          </div>

          <div className="space-y-2 pt-3">
            <div className="max-w-[86%] rounded-lg rounded-tl-sm bg-white/[0.06] px-2.5 py-2 text-[10.5px] leading-relaxed text-white/70">
              My headphones arrived damaged. Can I return them?
            </div>
            <div className="ml-auto max-w-[88%] rounded-lg rounded-tr-sm bg-white px-2.5 py-2 text-[10.5px] leading-relaxed text-ink-900">
              Found your order — it&apos;s within the window. Return approved, label on its
              way.
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-2">
              <Check className="h-3 w-3 text-emerald-400" />
              <span className="text-[9.5px] text-emerald-200/80">
                Resolved in 41s · no human needed
              </span>
            </div>
          </div>
        </div>

        <div className="relative grid grid-cols-3 gap-4 border-t border-white/10 pt-5">
          {[
            ["87.4%", "Resolution rate"],
            ["95+", "Languages"],
            ["4.8/5", "CSAT"],
          ].map(([v, l]) => (
            <div key={l}>
              <p className="text-[20px] font-semibold tracking-[-0.03em]">{v}</p>
              <p className="mt-0.5 text-[9.5px] uppercase tracking-[0.1em] text-white/30">
                {l}
              </p>
            </div>
          ))}
        </div>
      </aside>
    </main>
  );
}
