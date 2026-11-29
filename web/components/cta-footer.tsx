import { ArrowRight, Check, LogoMark } from "./icons";

const columns = [
  {
    title: "Product",
    links: [
      { label: "Overview", href: "/#product" },
      { label: "Actions", href: "/#product" },
      { label: "Procedures", href: "/#platform" },
      { label: "Widgets", href: "/#product" },
      { label: "Helpdesk", href: "/#platform" },
      { label: "Voice", href: "/#platform" },
    ],
  },
  {
    title: "Solutions",
    links: [
      { label: "Customer support", href: "/#solutions" },
      { label: "Sales", href: "/#solutions" },
      { label: "Product guidance", href: "/#solutions" },
      { label: "Ecommerce", href: "/#solutions" },
      { label: "Internal help", href: "/#solutions" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Docs", href: "/demo" },
      { label: "API reference", href: "/demo" },
      { label: "Changelog", href: "/demo" },
      { label: "Blog", href: "/demo" },
      { label: "Security", href: "/#platform" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/#customers" },
      { label: "Customers", href: "/#customers" },
      { label: "Careers", href: "/demo" },
      { label: "Contact", href: "/demo" },
      { label: "Book a demo", href: "/demo" },
      { label: "Sign in", href: "/login" },
    ],
  },
];

export function CTAFooter() {
  return (
    <>
      <section id="demo" className="scroll-mt-24 px-5 pb-16 sm:px-8">
        <div className="mx-auto max-w-[1200px] overflow-hidden rounded-[2rem] bg-ink-900 px-6 py-12 text-white sm:px-12 sm:py-16">
          <div className="relative grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div className="pointer-events-none absolute -right-24 -top-32 h-[320px] w-[320px] rounded-full bg-[radial-gradient(closest-side,rgba(47,91,255,0.45),transparent)]" />
            <div className="relative">
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/40">
                Get started
              </p>
              <h2 className="mt-3 text-balance text-[30px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[40px]">
                Put the next thousand conversations{" "}
                <span className="font-display font-normal italic text-white/60">
                  on autopilot.
                </span>
              </h2>
              <p className="mt-3 max-w-[460px] text-[13.5px] leading-relaxed text-white/50">
                Start free, connect one source, and see your first resolution in minutes.
                No credit card required.
              </p>
              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[11.5px] text-white/45">
                <span className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-400" /> 7-day trial
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-400" /> Cancel anytime
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-400" /> Migration help
                </span>
              </div>
            </div>

            <div className="relative">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur">
                <label htmlFor="work-email" className="text-[10.5px] uppercase tracking-[0.12em] text-white/40">
                  Work email
                </label>
                <form action="/signup" method="get" className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="work-email"
                    name="email"
                    type="email"
                    required
                    placeholder="you@company.com"
                    className="h-11 w-full rounded-full border border-white/15 bg-white/5 px-4 text-[13px] text-white placeholder:text-white/30 focus:border-white/40 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-white px-5 text-[12.5px] font-medium text-ink-900 transition hover:bg-white/90"
                  >
                    Start free
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </form>
                <p className="mt-2.5 text-[10px] leading-relaxed text-white/30">
                  By continuing you agree to the Terms and Privacy Policy.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-ink-200/70 bg-cream/60">
        <div className="container-x py-14">
          <div className="grid gap-10 lg:grid-cols-[1.3fr_2fr]">
            <div>
              <LogoMark />
              <p className="mt-4 max-w-[280px] text-[12.5px] leading-relaxed text-ink-500">
                AI agents for customer experience. Built, deployed, and improved from one
                platform.
              </p>
              <div className="mt-5 flex items-center gap-2">
                <span className="rounded-full border border-ink-200 bg-white px-2.5 py-1 text-[9.5px] font-medium uppercase tracking-[0.1em] text-ink-400">
                  SOC 2 Type II
                </span>
                <span className="rounded-full border border-ink-200 bg-white px-2.5 py-1 text-[9.5px] font-medium uppercase tracking-[0.1em] text-ink-400">
                  GDPR
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
              {columns.map((col) => (
                <div key={col.title}>
                  <p className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-ink-400">
                    {col.title}
                  </p>
                  <ul className="mt-3 space-y-2">
                    {col.links.map((l) => (
                      <li key={l.label}>
                        <a
                          href={l.href}
                          className="text-[12px] text-ink-600 transition hover:text-ink-900"
                        >
                          {l.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-ink-200/70 pt-6 sm:flex-row sm:items-center">
            <p className="text-[11px] text-ink-400">
              © {new Date().getFullYear()} Axiom Labs, Inc. All rights reserved.
            </p>
            <div className="flex items-center gap-5 text-[11px] text-ink-400">
              <a href="#" className="hover:text-ink-700">Privacy</a>
              <a href="#" className="hover:text-ink-700">Terms</a>
              <a href="#" className="hover:text-ink-700">DPA</a>
              <a href="#" className="hover:text-ink-700">Cookies</a>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
