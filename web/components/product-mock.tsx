import { Check, Sparkle } from "./icons";

function SidebarItem({
  label,
  active,
  dot,
}: {
  label: string;
  active?: boolean;
  dot?: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[11.5px] ${
        active ? "bg-ink-900 text-white" : "text-ink-500"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-white/70" : dot ? "bg-emerald-500" : "bg-ink-300"
        }`}
      />
      {label}
    </div>
  );
}

export function ProductMock() {
  return (
    <div className="relative">
      <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-accent-soft via-white to-[#EFE9FF] blur-2xl" />

      <div className="overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-lift">
        {/* Browser chrome */}
        <div className="flex items-center gap-2 border-b border-ink-200/80 bg-[#FBFBF9] px-3.5 py-2.5">
          <span className="h-2 w-2 rounded-full bg-[#E5E5DF]" />
          <span className="h-2 w-2 rounded-full bg-[#E5E5DF]" />
          <span className="h-2 w-2 rounded-full bg-[#E5E5DF]" />
          <div className="mx-auto flex items-center gap-2 rounded-md border border-ink-200/80 bg-white px-3 py-1 text-[10px] text-ink-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            app.axiom.co/agents/support
          </div>
          <div className="h-4 w-4 rounded-full bg-ink-100" />
        </div>

        <div className="grid grid-cols-[132px_1fr] sm:grid-cols-[150px_1fr]">
          {/* Sidebar */}
          <aside className="border-r border-ink-200/80 bg-[#FCFCFA] p-3">
            <div className="mb-4 flex items-center gap-2 px-1">
              <span className="grid h-5 w-5 place-items-center rounded-md bg-ink-900 text-[9px] font-bold text-white">
                A
              </span>
              <div className="leading-none">
                <p className="text-[10.5px] font-semibold">Support</p>
                <p className="mt-0.5 text-[8.5px] text-ink-400">Axiom team</p>
              </div>
            </div>

            <p className="mb-1.5 px-1 text-[8px] font-medium uppercase tracking-[0.16em] text-ink-400">
              Build
            </p>
            <div className="space-y-0.5">
              <SidebarItem label="Instructions" />
              <SidebarItem label="Data sources" dot />
              <SidebarItem label="Actions" dot />
              <SidebarItem label="Procedures" />
              <SidebarItem label="Widgets" />
            </div>

            <p className="mb-1.5 mt-4 px-1 text-[8px] font-medium uppercase tracking-[0.16em] text-ink-400">
              Operate
            </p>
            <div className="space-y-0.5">
              <SidebarItem label="Playground" active />
              <SidebarItem label="Conversations" />
              <SidebarItem label="Analytics" />
              <SidebarItem label="Helpdesk" />
            </div>

            <div className="mt-4 rounded-lg border border-ink-200/80 bg-white p-2">
              <p className="text-[8px] uppercase tracking-[0.12em] text-ink-400">Resolution</p>
              <p className="mt-0.5 text-[15px] font-semibold tracking-tight">87.4%</p>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-ink-100">
                <div className="h-full w-[87%] rounded-full bg-emerald-500" />
              </div>
            </div>
          </aside>

          {/* Main */}
          <div className="flex min-w-0 flex-col bg-white">
            <div className="flex items-center justify-between border-b border-ink-200/80 px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium">Playground</span>
                <span className="rounded-full border border-ink-200 px-1.5 py-px text-[8px] text-ink-400">
                  Chat bubble
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="rounded-full border border-ink-200 px-2 py-0.5 text-[8.5px] text-ink-500">
                  Preview
                </span>
                <span className="rounded-full bg-ink-900 px-2 py-0.5 text-[8.5px] font-medium text-white">
                  Publish
                </span>
              </div>
            </div>

            <div className="grid flex-1 grid-cols-1 sm:grid-cols-[1fr_1.35fr]">
              {/* Config panel */}
              <div className="hidden border-r border-ink-200/80 p-3 sm:block">
                <div className="mb-2 flex gap-1.5">
                  {["Overview", "Display", "Voice"].map((t, i) => (
                    <span
                      key={t}
                      className={`rounded-md px-1.5 py-1 text-[8px] ${
                        i === 0 ? "bg-ink-100 font-medium text-ink-800" : "text-ink-400"
                      }`}
                    >
                      {t}
                    </span>
                  ))}
                </div>

                <div className="rounded-lg border border-ink-200/80 p-2">
                  <p className="text-[8px] uppercase tracking-[0.12em] text-ink-400">Model</p>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="flex items-center gap-1 text-[10px] font-medium">
                      <Sparkle className="h-3 w-3 text-accent" /> Auto
                    </span>
                    <span className="text-[8px] text-ink-400">frontier</span>
                  </div>
                </div>

                <div className="mt-2 rounded-lg border border-ink-200/80 p-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[8px] uppercase tracking-[0.12em] text-ink-400">
                      Knowledge
                    </p>
                    <span className="flex items-center gap-1 text-[8px] text-emerald-600">
                      <span className="h-1 w-1 rounded-full bg-emerald-500" /> Synced
                    </span>
                  </div>
                  <p className="mt-1 text-[9.5px] text-ink-600">24 sources · 1.8 MB</p>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-ink-100">
                    <div className="h-full w-[62%] rounded-full bg-ink-800" />
                  </div>
                </div>

                <div className="mt-2 rounded-lg border border-ink-200/80 p-2">
                  <p className="text-[8px] uppercase tracking-[0.12em] text-ink-400">
                    Instructions
                  </p>
                  <div className="mt-1 space-y-1">
                    <div className="h-1 w-full rounded bg-ink-100" />
                    <div className="h-1 w-[88%] rounded bg-ink-100" />
                    <div className="h-1 w-[94%] rounded bg-ink-100" />
                    <div className="h-1 w-[64%] rounded bg-ink-100" />
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-1">
                  {["Refunds", "Order lookup", "Escalate"].map((a) => (
                    <span
                      key={a}
                      className="rounded-full border border-ink-200 px-1.5 py-0.5 text-[8px] text-ink-500"
                    >
                      {a}
                    </span>
                  ))}
                </div>
              </div>

              {/* Chat */}
              <div className="dot-grid relative flex min-h-[280px] items-center justify-center bg-[#FBFBF9] p-3">
                <div className="mx-auto max-w-[260px] overflow-hidden rounded-xl border border-ink-200 bg-white shadow-soft">
                  <div className="flex items-center justify-between border-b border-ink-200/70 px-2.5 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="grid h-4 w-4 place-items-center rounded-full bg-ink-900 text-[7px] font-bold text-white">
                        A
                      </span>
                      <span className="text-[9.5px] font-medium">Axiom support</span>
                    </div>
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  </div>

                  <div className="space-y-2 px-2.5 py-2.5">
                    <div className="max-w-[85%] rounded-lg rounded-tl-sm bg-ink-50 px-2 py-1.5 text-[8.5px] leading-relaxed text-ink-700">
                      Hi Maya — I can see order #10482. Want me to start the return?
                    </div>
                    <div className="ml-auto max-w-[85%] rounded-lg rounded-tr-sm bg-ink-900 px-2 py-1.5 text-[8.5px] leading-relaxed text-white">
                      Yes, the headphones arrived damaged.
                    </div>
                    <div className="max-w-[92%] space-y-1.5 rounded-lg rounded-tl-sm border border-emerald-200 bg-emerald-50/60 p-2">
                      <p className="flex items-center gap-1 text-[8.5px] font-medium text-emerald-800">
                        <Check className="h-2.5 w-2.5" /> Return approved
                      </p>
                      <p className="text-[8px] leading-relaxed text-emerald-900/70">
                        Label created · refund in 3–5 days
                      </p>
                      <div className="flex gap-1">
                        <span className="rounded bg-white px-1.5 py-0.5 text-[7.5px] font-medium text-emerald-800">
                          Download label
                        </span>
                        <span className="rounded border border-emerald-200 px-1.5 py-0.5 text-[7.5px] text-emerald-800">
                          Track
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-ink-200/70 p-2">
                    <div className="flex items-center justify-between rounded-lg border border-ink-200 px-2 py-1.5">
                      <span className="text-[8px] text-ink-400">Message…</span>
                      <span className="grid h-4 w-4 place-items-center rounded-full bg-ink-900 text-[7px] text-white">
                        ↑
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Outside-window floating cards */}
      <div className="absolute -right-3 -top-3 hidden rounded-xl border border-ink-200 bg-white px-3 py-2 shadow-soft sm:block">
        <p className="text-[7px] uppercase tracking-[0.12em] text-ink-400">Shopify</p>
        <p className="text-[10.5px] font-semibold">Order #10482</p>
      </div>

      {/* Under-card caption */}
      <div className="mt-3 flex items-center justify-between px-1 text-[11px] text-ink-400">
        <span>Handled by AI · 41 seconds</span>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Published 2m ago
        </span>
      </div>
    </div>
  );
}
