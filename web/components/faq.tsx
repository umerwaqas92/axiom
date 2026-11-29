const faqs = [
  {
    q: "Do we need engineers to launch?",
    a: "No. Add your sources, write or pick instructions, and publish. Developers can go deeper with the API, CLI, SDKs, and MCP, but nothing is required to get live.",
  },
  {
    q: "What does the agent learn from?",
    a: "Your website and help center, PDFs and documents, plain text, Q&As, Notion pages, and past resolved tickets. It answers from those sources and says when something isn't covered.",
  },
  {
    q: "Which channels can we deploy on?",
    a: "Website chat, a hosted help page, email, phone and voice, WhatsApp, Messenger, Instagram, Slack, and helpdesks such as Zendesk and Intercom.",
  },
  {
    q: "Can it hand a conversation to a person?",
    a: "Yes. It can open a ticket or route to live chat with the transcript, customer details, and an AI summary attached, so nobody starts over.",
  },
  {
    q: "How long does setup take?",
    a: "Most teams have a working agent the same day. A production rollout with procedures, actions, and tested edge cases typically takes one to two weeks.",
  },
  {
    q: "Is it secure enough for enterprise?",
    a: "We are SOC 2 Type II audited and GDPR compliant, with HIPAA-eligible workspaces, SSO, audit logs, custom roles, and encryption in transit and at rest.",
  },
];

export function FAQ() {
  return (
    <section className="py-20 sm:py-24">
      <div className="container-x">
        <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
          <div>
            <p className="eyebrow">FAQ</p>
            <h2 className="mt-3 text-[28px] font-semibold leading-tight tracking-[-0.03em] sm:text-[34px]">
              Questions,{" "}
              <span className="font-display font-normal italic text-ink-400">answered.</span>
            </h2>
            <p className="mt-3 max-w-[280px] text-[13px] leading-relaxed text-ink-500">
              Still deciding? Talk to a product specialist — no demo gate, no pressure.
            </p>
            <a
              href="/demo"
              className="mt-4 inline-flex text-[12.5px] font-medium text-ink-800 underline decoration-ink-300 underline-offset-4 hover:decoration-ink-900"
            >
              Book a 20-minute call
            </a>
          </div>

          <div className="divide-y divide-ink-200/80 border-y border-ink-200/80">
            {faqs.map((f) => (
              <details key={f.q} className="group py-1">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 [&::-webkit-details-marker]:hidden">
                  <span className="text-[13.5px] font-medium text-ink-800">{f.q}</span>
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-ink-200 text-ink-500 transition group-open:rotate-45">
                    <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                    </svg>
                  </span>
                </summary>
                <p className="max-w-[560px] pb-4 pr-8 text-[12.5px] leading-relaxed text-ink-500">
                  {f.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
