import { ArrowUpRight, Bolt, Chat, Layers } from "./icons";

const cases = [
  {
    icon: Chat,
    title: "Customer support",
    body: "Resolve complex questions accurately across chat, email, phone, and WhatsApp — from your approved knowledge.",
    points: ["24/7 first response", "Order and refund actions", "Human handoff with context"],
    accent: "from-[#E8EDFF] to-white",
    iconColor: "text-accent",
  },
  {
    icon: Bolt,
    title: "Sales",
    body: "Engage prospects, answer product and pricing questions, and guide the conversation toward a booked call.",
    points: ["Lead qualification", "Meeting booking", "CRM-ready summaries"],
    accent: "from-[#EAF7EF] to-white",
    iconColor: "text-emerald-600",
  },
  {
    icon: Layers,
    title: "Product guidance",
    body: "Help customers find the right product and understand it in a clear, on-brand voice that matches your team.",
    points: ["Catalog and comparison", "Setup guidance", "In-product answers"],
    accent: "from-[#F5ECFF] to-white",
    iconColor: "text-violet-600",
  },
];

export function UseCases() {
  return (
    <section id="solutions" className="scroll-mt-24 py-20 sm:py-28">
      <div className="container-x">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-[620px]">
            <p className="eyebrow">One agent, every interaction</p>
            <h2 className="mt-4 text-balance text-[32px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[44px]">
              Three jobs.{" "}
              <span className="font-display font-normal italic text-ink-400">
                One source of truth.
              </span>
            </h2>
          </div>
          <p className="max-w-[360px] text-[14.5px] leading-relaxed text-ink-500">
            Stop stitching together a chatbot, a helpdesk, and a knowledge base. Axiom
            runs support, sales, and product guidance from the same agent.
          </p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {cases.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.title}
                href="#platform"
                className="group relative overflow-hidden rounded-3xl border border-ink-200/80 bg-white p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
              >
                <div
                  className={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b ${item.accent} opacity-70`}
                />
                <div className="relative">
                  <div className="flex items-start justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-xl border border-white/70 bg-white shadow-sm">
                      <Icon className={`h-5 w-5 ${item.iconColor}`} />
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-ink-300 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink-900" />
                  </div>

                  <h3 className="mt-6 text-[19px] font-semibold tracking-[-0.02em]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
                    {item.body}
                  </p>

                  <ul className="mt-5 space-y-2 border-t border-ink-200/70 pt-5">
                    {item.points.map((p) => (
                      <li
                        key={p}
                        className="flex items-center gap-2 text-[12.5px] text-ink-600"
                      >
                        <span className="h-1 w-1 rounded-full bg-ink-300" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
