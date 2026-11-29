import { Button } from "@/components/ui/button";
import { GridIcon, PlusIcon } from "@/components/dashboard/icons";
import { Badge, Card, PageHeader } from "@/components/dashboard/ui";

const widgets = [
  { name: "Pricing table", desc: "Plan comparison with monthly / yearly toggle.", tag: "Commerce", shown: 412, ctr: "8.4%" },
  { name: "Order tracker", desc: "Status timeline with delivery updates.", tag: "Support", shown: 286, ctr: "12.1%" },
  { name: "Product card", desc: "Image, price, rating, and add to cart.", tag: "Commerce", shown: 198, ctr: "6.2%" },
  { name: "Booking slots", desc: "Available times with one-tap booking.", tag: "Scheduling", shown: 164, ctr: "18.7%" },
  { name: "Subscription card", desc: "Plan, renewal date, upgrade and cancel.", tag: "Billing", shown: 121, ctr: "9.9%" },
  { name: "Case form", desc: "Structured intake for escalations.", tag: "Support", shown: 87, ctr: "22.3%" },
];

export default function WidgetsPage() {
  return (
    <div className="mx-auto max-w-[1100px] space-y-4">
      <PageHeader
        title="Widgets"
        description="Replies with interfaces, not walls of text."
        actions={
          <Button variant="default" size="sm" className="inline-flex items-center gap-1.5 rounded-lg bg-ink-900 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-ink-800 h-auto">
            <PlusIcon className="h-3.5 w-3.5" /> Create widget
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Widget appearances", "1,268", "last 30 days"],
          ["Click-through", "11.2%", "+2.1% vs last month"],
          ["Tracked elements", "34", "buttons, links, fields"],
        ].map(([l, v, h]) => (
          <Card key={l} className="p-4">
            <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400">{l}</p>
            <p className="mt-1 text-[20px] font-semibold tracking-[-0.03em]">{v}</p>
            <p className="text-[9.5px] text-ink-400">{h}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {widgets.map((w) => (
          <Card key={w.name} className="flex flex-col overflow-hidden">
            <div className="flex h-[120px] items-center justify-center border-b border-ink-200/70 bg-[#FCFCFA] p-3">
              <div className="w-full max-w-[190px] rounded-lg border border-ink-200 bg-white p-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="h-1.5 w-12 rounded bg-ink-200" />
                  <span className="h-3 w-7 rounded bg-ink-900" />
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <div className="rounded border border-ink-200 p-1.5">
                    <div className="h-1 w-8 rounded bg-ink-200" />
                    <div className="mt-1 h-2 w-10 rounded bg-ink-900" />
                    <div className="mt-1 h-1 w-full rounded bg-ink-100" />
                    <div className="mt-0.5 h-1 w-3/4 rounded bg-ink-100" />
                  </div>
                  <div className="rounded border border-accent/40 bg-accent-soft/40 p-1.5">
                    <div className="h-1 w-8 rounded bg-accent/30" />
                    <div className="mt-1 h-2 w-10 rounded bg-accent" />
                    <div className="mt-1 h-1 w-full rounded bg-accent/20" />
                    <div className="mt-0.5 h-1 w-3/4 rounded bg-accent/20" />
                  </div>
                </div>
              </div>
            </div>
            <div className="flex flex-1 flex-col p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[11.5px] font-medium">{w.name}</p>
                <Badge>{w.tag}</Badge>
              </div>
              <p className="mt-0.5 flex-1 text-[10px] leading-relaxed text-ink-500">{w.desc}</p>
              <div className="mt-2.5 flex items-center justify-between border-t border-ink-200/70 pt-2 text-[9px] text-ink-400">
                <span>{w.shown} shown</span>
                <span>{w.ctr} CTR</span>
              </div>
            </div>
          </Card>
        ))}

        <Button variant="outline" size="sm" className="flex min-h-[230px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-ink-300 bg-white/40 p-4 transition hover:border-ink-400 hover:bg-white h-auto">
          <span className="grid h-9 w-9 place-items-center rounded-full border border-ink-200 bg-white text-ink-500">
            <GridIcon className="h-4 w-4" />
          </span>
          <span className="text-[11.5px] font-medium text-ink-700">Build your own</span>
          <span className="max-w-[170px] text-center text-[10px] leading-relaxed text-ink-400">
            Describe it in plain English or start from code.
          </span>
        </Button>
      </div>
    </div>
  );
}
