import { ArrowRight, Check, Play, Sparkle } from "./icons";
import { ProductMock } from "./product-mock";

export function Hero() {
  return (
    <section className="relative overflow-hidden pb-16 pt-10 sm:pb-24 sm:pt-16">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-x-0 top-0 h-[520px] grid-lines opacity-60 mask-fade-b" />
        <div className="absolute -top-24 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(47,91,255,0.10),transparent)]" />
      </div>

      <div className="container-x">
        <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_1.18fr] lg:gap-10">
          <div className="animate-fade-up">
            <a
              href="#platform"
              className="group inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white/60 px-3 py-1.5 text-[11.5px] text-ink-600 backdrop-blur transition hover:border-ink-300"
            >
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-accent-soft text-accent">
                <Sparkle className="h-2.5 w-2.5" />
              </span>
              Now with voice, email, and WhatsApp
              <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
            </a>

            <h1 className="mt-6 text-balance text-[40px] font-semibold leading-[1.03] tracking-[-0.04em] sm:text-[52px] lg:text-[56px]">
              Customer support
              <br className="hidden sm:block" /> that{" "}
              <span className="font-display font-normal italic tracking-[-0.01em] text-accent">
                resolves itself.
              </span>
            </h1>

            <p className="mt-5 max-w-[520px] text-[15.5px] leading-relaxed text-ink-500 sm:text-[16.5px]">
              Axiom builds AI agents that answer from your own knowledge, take action in
              your systems, and hand off to your team with the full story — across chat,
              email, and voice.
            </p>

            <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              <a href="/signup" className="btn-primary group w-full px-6 py-3.5 sm:w-auto">
                Start free trial
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </a>
              <a href="#platform" className="btn-secondary group w-full px-5 py-3.5 sm:w-auto">
                <Play className="h-4 w-4 text-ink-500" />
                Watch 2-min tour
              </a>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-ink-400">
              <span className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-600" /> No credit card
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-600" /> Live in minutes
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-600" /> SOC 2 Type II
              </span>
            </div>

            <div className="mt-9 max-w-[420px] border-t border-ink-200/80 pt-5">
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-400">
                Trusted by customer teams at
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] font-medium text-ink-400">
                <span>Northwind</span>
                <span>Lumen</span>
                <span>Atlas</span>
                <span>Verve</span>
                <span>Kite</span>
              </div>
            </div>
          </div>

          <div className="animate-fade-up [animation-delay:120ms]">
            <ProductMock />
          </div>
        </div>
      </div>
    </section>
  );
}
