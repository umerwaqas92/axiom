import { Chart, Check, Plug, Shield, Sparkle } from "./icons";

function Cell({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`group relative overflow-hidden rounded-3xl border border-ink-200/80 bg-white p-6 shadow-soft transition-shadow hover:shadow-lift ${className}`}
    >
      {children}
    </div>
  );
}

function Title({
  eyebrow,
  title,
  body,
}: {
  eyebrow: string;
  title: string;
  body: string;
}) {
  return (
    <div>
      <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-ink-400">
        {eyebrow}
      </p>
      <h3 className="mt-2 text-[19px] font-semibold tracking-[-0.02em]">{title}</h3>
      <p className="mt-1.5 text-[13px] leading-relaxed text-ink-500">{body}</p>
    </div>
  );
}

export function Features() {
  return (
    <section id="product" className="scroll-mt-24 border-t border-ink-200/70 bg-cream/50 py-20 sm:py-28">
      <div className="container-x">
        <div className="mx-auto max-w-[720px] text-center">
          <p className="eyebrow justify-center">The complete platform</p>
          <h2 className="mt-4 text-balance text-[32px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[44px]">
            Everything an agent needs to{" "}
            <span className="font-display font-normal italic text-ink-400">finish the job.</span>
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-500">
            Knowledge, actions, procedures, and a human helpdesk in one place — so the
            conversation ends resolved, not deflected.
          </p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-6">
          {/* Knowledge */}
          <Cell className="md:col-span-4">
            <div className="grid gap-8 sm:grid-cols-[1.05fr_1fr] sm:items-center">
              <Title
                eyebrow="Knowledge"
                title="Answers grounded in what you approve"
                body="Point it at your help center, policies, files, and past tickets. Every answer cites its source — and says when it doesn't know."
              />
              <div className="rounded-2xl border border-ink-200/80 bg-[#FCFCFA] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-medium uppercase tracking-[0.14em] text-ink-400">
                    Sources
                  </span>
                  <span className="flex items-center gap-1 text-[9px] text-emerald-600">
                    <span className="h-1 w-1 rounded-full bg-emerald-500" /> Synced
                  </span>
                </div>
                <div className="mt-2 space-y-1.5">
                  {[
                    ["Returns policy", "PDF · 12 KB"],
                    ["help.axiom.co", "URL · 84 pages"],
                    ["Notion · Product", "Synced"],
                  ].map(([name, meta]) => (
                    <div
                      key={name}
                      className="flex items-center justify-between rounded-lg border border-ink-200/70 bg-white px-2.5 py-2"
                    >
                      <span className="text-[10px] font-medium text-ink-700">{name}</span>
                      <span className="text-[8.5px] text-ink-400">{meta}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-accent-soft/70 px-2.5 py-2">
                  <Check className="h-3 w-3 text-accent" />
                  <span className="text-[9px] font-medium text-accent-dark">
                    Cited 3 sources in the last answer
                  </span>
                </div>
              </div>
            </div>
          </Cell>

          {/* Actions */}
          <Cell className="md:col-span-2">
            <Title
              eyebrow="Actions"
              title="Takes action, not notes"
              body="Look up orders, issue refunds, book meetings, or call your own API — inside the limits you set."
            />
            <div className="mt-5 space-y-2">
              {[
                ["Shopify", "Order #10482", "bg-emerald-500"],
                ["Stripe", "Refund issued", "bg-violet-500"],
                ["Cal.com", "Meeting booked", "bg-accent"],
              ].map(([tool, result, dot]) => (
                <div
                  key={tool}
                  className="flex items-center justify-between rounded-xl border border-ink-200/70 bg-[#FCFCFA] px-3 py-2.5"
                >
                  <span className="flex items-center gap-2 text-[11px] font-medium">
                    <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
                    {tool}
                  </span>
                  <span className="text-[9px] text-ink-500">{result}</span>
                </div>
              ))}
            </div>
          </Cell>

          {/* Procedures */}
          <Cell className="md:col-span-3">
            <Title
              eyebrow="Procedures"
              title="The same steps, every time"
              body="Write an SOP in plain English. The agent follows it step by step, with conditions and actions built in."
            />
            <div className="mt-5 rounded-2xl border border-ink-200/80 bg-[#FCFCFA] p-4">
              <ol className="space-y-2.5">
                {[
                  "Ask for order number or email",
                  "Look up the order in Shopify",
                  "Check the return window",
                  "Create the return and refund",
                ].map((step, i) => (
                  <li key={step} className="flex items-start gap-2.5">
                    <span className="mt-px grid h-4 w-4 shrink-0 place-items-center rounded-full bg-ink-900 text-[8px] font-medium text-white">
                      {i + 1}
                    </span>
                    <span className="text-[11px] leading-relaxed text-ink-600">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </Cell>

          {/* Helpdesk */}
          <Cell className="md:col-span-3">
            <Title
              eyebrow="Helpdesk"
              title="Hand off without losing the thread"
              body="When a human is needed, the ticket arrives with the transcript, the customer, and everything already tried."
            />
            <div className="mt-5 rounded-2xl border border-ink-200/80 bg-[#FCFCFA] p-3">
              <div className="flex items-center justify-between border-b border-ink-200/70 pb-2">
                <span className="text-[10px] font-medium">Ticket #4821</span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[8px] font-medium text-amber-700">
                  On you
                </span>
              </div>
              <div className="mt-2 space-y-1.5">
                <div className="h-1 w-[92%] rounded bg-ink-100" />
                <div className="h-1 w-[78%] rounded bg-ink-100" />
                <div className="h-1 w-[85%] rounded bg-ink-100" />
              </div>
              <div className="mt-3 flex items-center gap-1.5">
                <span className="rounded-md border border-ink-200 bg-white px-1.5 py-0.5 text-[8px] text-ink-500">
                  AI summary
                </span>
                <span className="rounded-md border border-ink-200 bg-white px-1.5 py-0.5 text-[8px] text-ink-500">
                  Full transcript
                </span>
              </div>
            </div>
          </Cell>

          {/* Widgets */}
          <Cell className="md:col-span-2">
            <Title
              eyebrow="Widgets"
              title="Replies with interfaces"
              body="Product cards, slot pickers, and carts render inline."
            />
            <div className="mt-5 space-y-2">
              <div className="rounded-xl border border-ink-200/80 bg-white p-2.5">
                <div className="h-12 w-full rounded-md bg-gradient-to-br from-ink-100 to-ink-50" />
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[9px] font-medium">Studio headphones</span>
                  <span className="text-[9px] text-ink-500">$189</span>
                </div>
              </div>
              <div className="flex gap-1.5">
                {["9:00", "10:30", "1:00"].map((t, i) => (
                  <span
                    key={t}
                    className={`flex-1 rounded-md border px-1 py-1 text-center text-[8px] ${
                      i === 1
                        ? "border-ink-900 bg-ink-900 text-white"
                        : "border-ink-200 text-ink-500"
                    }`}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </Cell>

          {/* Analytics */}
          <Cell className="md:col-span-2">
            <Title
              eyebrow="Analytics"
              title="See what actually resolved"
              body="Resolution, topics, sentiment, and escalations."
            />
            <div className="mt-5 rounded-xl border border-ink-200/80 bg-white p-3">
              <div className="flex items-end justify-between gap-1">
                {[38, 52, 44, 66, 58, 74, 69, 86, 78, 92].map((h, i) => (
                  <div
                    key={i}
                    className={`w-full rounded-sm ${i > 6 ? "bg-ink-900" : "bg-ink-200"}`}
                    style={{ height: `${h * 0.7}px` }}
                  />
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between text-[8px] text-ink-400">
                <span>Mon</span>
                <span className="font-medium text-emerald-600">+14.2%</span>
                <span>Sun</span>
              </div>
            </div>
          </Cell>

          {/* Security */}
          <Cell className="md:col-span-2">
            <Title
              eyebrow="Trust"
              title="Enterprise from day one"
              body="SOC 2 Type II, GDPR, and HIPAA-eligible on Enterprise."
            />
            <div className="mt-5 grid grid-cols-2 gap-2">
              {[
                ["SOC 2", Shield],
                ["GDPR", Shield],
                ["HIPAA", Shield],
                ["SSO", Shield],
              ].map(([label, Icon]) => {
                const I = Icon as typeof Shield;
                return (
                  <div
                    key={label as string}
                    className="flex items-center gap-1.5 rounded-lg border border-ink-200/70 bg-[#FCFCFA] px-2 py-2 text-[9px] font-medium text-ink-600"
                  >
                    <I className="h-3 w-3 text-ink-400" />
                    {label as string}
                  </div>
                );
              })}
            </div>
          </Cell>
        </div>
      </div>
    </section>
  );
}
