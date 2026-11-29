import { Button } from "@/components/ui/button";
import { PlusIcon, WorkflowIcon } from "@/components/dashboard/icons";
import { Badge, Card, PageHeader } from "@/components/dashboard/ui";
import { procedures } from "@/lib/mock";

const templates = [
  ["Order status lookup", "Check details and shipping status."],
  ["Cancel subscription", "Capture reason and confirm."],
  ["Password reset", "Verify and restore access."],
  ["Product exchange", "Swap size or color."],
];

export default function ProceduresPage() {
  return (
    <div className="mx-auto max-w-[1100px] space-y-4">
      <PageHeader
        title="Procedures"
        description="Multi-step workflows written in plain English."
        actions={
          <Button variant="default" size="sm" className="inline-flex items-center gap-1.5 rounded-lg bg-ink-900 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-ink-800 h-auto">
            <PlusIcon className="h-3.5 w-3.5" /> Add procedure
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="space-y-3">
          <div className="flex items-center gap-1 border-b border-ink-200/80">
            {["My procedures", "Templates"].map((t, i) => (
              <Button
                key={t}
                variant="ghost"
                size="sm"
                className={`h-auto px-3 py-2 text-[11px] font-medium hover:bg-transparent ${
                  i === 0 ? "border-b-2 border-ink-900 text-ink-900" : "text-ink-400 hover:text-ink-700"
                }`}
              >
                {t}
              </Button>
            ))}
            <span className="ml-auto pb-2 text-[10px] text-ink-400">3 active · 1 draft</span>
          </div>

          {procedures.map((p) => (
            <Card key={p.name} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-ink-100 text-ink-600">
                    <WorkflowIcon className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[12.5px] font-medium">{p.name}</p>
                      <Badge tone={p.status === "Active" ? "success" : "warning"}>{p.status}</Badge>
                    </div>
                    <p className="mt-0.5 text-[10.5px] text-ink-500">{p.desc}</p>
                  </div>
                </div>
                <span className="shrink-0 text-[10px] text-ink-400">{p.runs} runs</span>
              </div>

              <div className="mt-3 grid gap-2 rounded-xl border border-ink-200/70 bg-[#FCFCFA] p-3 sm:grid-cols-2">
                {p.steps.map((s, i) => (
                  <div key={s} className="flex items-start gap-2">
                    <span className="mt-px grid h-4 w-4 shrink-0 place-items-center rounded-full bg-ink-900 text-[8px] font-medium text-white">
                      {i + 1}
                    </span>
                    <span className="text-[10px] leading-relaxed text-ink-600">{s}</span>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-ink-200/70 pt-2.5">
                <span className="text-[9.5px] text-ink-400">Uses Shopify · Stripe</span>
                <Button variant="ghost" size="sm" className="text-[10px] font-medium text-ink-500 hover:text-ink-900 h-auto">
                  Edit procedure →
                </Button>
              </div>
            </Card>
          ))}
        </div>

        <div className="space-y-3">
          <Card className="p-4">
            <p className="text-[11px] font-medium">Start from a template</p>
            <p className="mt-0.5 text-[10px] text-ink-400">Prebuilt flows you can adapt.</p>
            <div className="mt-3 space-y-2">
              {templates.map(([name, desc]) => (
                <Button variant="outline" size="sm"
                  key={name}
                  className="w-full rounded-lg border border-ink-200 p-2.5 text-left transition hover:border-ink-300 hover:bg-ink-50/50 h-auto"
                >
                  <p className="text-[10.5px] font-medium text-ink-800">{name}</p>
                  <p className="mt-0.5 text-[9.5px] text-ink-400">{desc}</p>
                </Button>
              ))}
            </div>
            <Button variant="outline" size="sm" className="mt-3 w-full rounded-lg border border-ink-200 py-1.5 text-[10px] font-medium text-ink-600 hover:border-ink-300 h-auto">
              Browse all templates
            </Button>
          </Card>

          <Card className="p-4">
            <p className="text-[11px] font-medium">Why procedures</p>
            <p className="mt-1 text-[10px] leading-relaxed text-ink-500">
              A procedure makes the agent follow the same steps, in the same order, for
              every customer. Edit once and every conversation updates.
            </p>
            <div className="mt-3 rounded-lg bg-accent-soft/50 p-2.5 text-[9.5px] leading-relaxed text-accent-dark">
              Tip: keep steps under 8. If a flow is longer, split it into two procedures.
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
