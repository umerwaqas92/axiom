import { ArrowUpRight, Globe, Clock, Chart, Chat } from "./icons";

const stats = [
  { value: "50%", label: "of support volume handled end to end", icon: Chart },
  { value: "41s", label: "median first response, day or night", icon: Clock },
  { value: "95+", label: "languages, detected automatically", icon: Globe },
  { value: "4.8/5", label: "average customer satisfaction", icon: Chat },
];

const stories = [
  {
    company: "Northwind",
    quote:
      "Half of our inbound questions never reach the team now. The agent resolves them, and the ones that do reach us arrive with the full story.",
    name: "Maya Chen",
    role: "VP Customer Experience",
  },
  {
    company: "Lumen",
    quote:
      "We replaced three tools with one agent. The procedures alone removed the guesswork from every refund conversation.",
    name: "Daniel Okafor",
    role: "Head of Support",
  },
  {
    company: "Atlas",
    quote:
      "It answers in the customer's language and hands off in ours. Our CSAT went up before we finished the rollout.",
    name: "Sofia Almeida",
    role: "Director of Operations",
  },
];

export function Proof() {
  return (
    <section id="customers" className="scroll-mt-24 relative overflow-hidden bg-ink-900 py-20 text-white sm:py-28">
      <div className="pointer-events-none absolute inset-0 opacity-[0.07]">
        <div className="absolute inset-0 grid-lines" />
      </div>
      <div className="pointer-events-none absolute -right-40 top-0 h-[420px] w-[420px] rounded-full bg-[radial-gradient(closest-side,rgba(47,91,255,0.35),transparent)]" />

      <div className="container-x relative">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-white/40">
              <span className="h-1 w-1 rounded-full bg-emerald-400" /> Customer results
            </p>
            <blockquote className="mt-5 text-balance font-display text-[30px] font-normal leading-[1.15] tracking-[-0.01em] text-white/95 sm:text-[40px]">
              “We went from customers waiting in a queue to instant answers. The team now
              spends its time on the conversations that actually need a person.”
            </blockquote>
            <div className="mt-6 flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-[12px] font-medium">
                MC
              </span>
              <div>
                <p className="text-[13px] font-medium">Maya Chen</p>
                <p className="text-[11.5px] text-white/45">
                  VP Customer Experience, Northwind
                </p>
              </div>
            </div>

            <a
              href="/demo"
              className="mt-8 inline-flex items-center gap-2 text-[12.5px] font-medium text-white/80 transition hover:text-white"
            >
              Read the case study <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10">
            {stats.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="bg-ink-900 p-6 sm:p-7">
                  <Icon className="h-4 w-4 text-white/30" />
                  <p className="mt-5 text-[32px] font-semibold tracking-[-0.04em] sm:text-[38px]">
                    {s.value}
                  </p>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-white/45">
                    {s.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-16 grid gap-4 md:grid-cols-3">
          {stories.map((s) => (
            <a
              key={s.company}
              href="/demo"
              className="group rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-white/20 hover:bg-white/[0.06]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-white/80">{s.company}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-white/25 transition group-hover:text-white" />
              </div>
              <p className="mt-3 text-[12.5px] leading-relaxed text-white/55">{s.quote}</p>
              <p className="mt-4 text-[10.5px] text-white/35">
                {s.name} · {s.role}
              </p>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
