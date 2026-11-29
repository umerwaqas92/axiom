import { Check, Lock, Plug, Shield } from "./icons";

const badges = [
  { label: "SOC 2 Type II", note: "Audited" },
  { label: "GDPR", note: "Compliant" },
  { label: "HIPAA", note: "Enterprise" },
  { label: "SSO & SCIM", note: "Enterprise" },
  { label: "AES-256", note: "At rest" },
  { label: "TLS 1.3", note: "In transit" },
];

const integrations = [
  "Shopify",
  "Stripe",
  "Zendesk",
  "Intercom",
  "Salesforce",
  "HubSpot",
  "Slack",
  "WhatsApp",
  "Messenger",
  "Instagram",
  "Twilio",
  "Calendly",
  "Notion",
  "Linear",
  "Freshdesk",
  "Gorgias",
];

export function TrustIntegrations() {
  return (
    <>
      <section className="border-b border-ink-200/70 bg-cream/60 py-16">
        <div className="container-x">
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
            <div>
              <p className="eyebrow">Enterprise-grade security</p>
              <h2 className="mt-3 text-[26px] font-semibold leading-tight tracking-[-0.03em] sm:text-[32px]">
                Your data stays yours.{" "}
                <span className="font-display font-normal italic text-ink-400">
                  Always.
                </span>
              </h2>
              <p className="mt-3 max-w-[420px] text-[13.5px] leading-relaxed text-ink-500">
                Encrypted in transit and at rest, isolated per workspace, and never used
                to train models. Built for teams that get audited.
              </p>
              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[12px] text-ink-500">
                <span className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600" /> No model training
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600" /> Audit logs
                </span>
                <span className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600" /> Data residency
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {badges.map((b) => (
                <div
                  key={b.label}
                  className="flex items-center gap-3 rounded-xl border border-ink-200/80 bg-white px-3.5 py-3"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-ink-100/70 text-ink-500">
                    {b.label.includes("SOC") || b.label.includes("HIPAA") ? (
                      <Shield className="h-4 w-4" />
                    ) : (
                      <Lock className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[11.5px] font-medium text-ink-800">
                      {b.label}
                    </p>
                    <p className="text-[9.5px] uppercase tracking-[0.1em] text-ink-400">
                      {b.note}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="container-x">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow">Works with your stack</p>
              <h2 className="mt-3 text-[26px] font-semibold tracking-[-0.03em] sm:text-[32px]">
                Plug into the tools you already use
              </h2>
            </div>
            <p className="max-w-[330px] text-[13px] leading-relaxed text-ink-500">
              Native integrations for commerce, billing, messaging, scheduling, and
              helpdesks. REST and webhooks for everything else.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-2">
            {integrations.map((name) => (
              <span
                key={name}
                className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white px-3.5 py-2 text-[12px] font-medium text-ink-600 transition hover:border-ink-300 hover:text-ink-900"
              >
                <Plug className="h-3 w-3 text-ink-300" />
                {name}
              </span>
            ))}
            <a
              href="/demo"
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-ink-300 px-3.5 py-2 text-[12px] font-medium text-ink-500 transition hover:border-ink-400 hover:text-ink-900"
            >
              + 40 more
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
