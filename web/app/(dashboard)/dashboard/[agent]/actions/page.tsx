import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DotsIcon, FilterIcon, PlusIcon, SearchIcon, ZapIcon } from "@/components/dashboard/icons";
import { Toggle } from "@/components/dashboard/toggle";
import { Badge, Card, PageHeader, cn } from "@/components/dashboard/ui";
import { actions } from "@/lib/mock";

const glyph: Record<string, string> = {
  ticket: "E",
  chat: "C",
  shop: "S",
  stripe: "S",
  user: "L",
  cal: "C",
  slack: "S",
  globe: "W",
  code: "</>",
};

const typeTone: Record<string, "accent" | "success" | "warning" | "violet" | "neutral"> = {
  Support: "accent",
  Commerce: "success",
  Growth: "violet",
  Scheduling: "warning",
  Ops: "neutral",
  Research: "neutral",
  Custom: "neutral",
};

export default function ActionsPage() {
  const enabled = actions.filter((a) => a.enabled).length;

  return (
    <div className="mx-auto max-w-[1100px] space-y-4">
      <PageHeader
        title="Actions"
        description="Tools the agent can call to finish the job, not just answer."
        actions={
          <Button variant="default" size="sm" className="inline-flex items-center gap-1.5 rounded-lg bg-ink-900 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-ink-800 h-auto">
            <PlusIcon className="h-3.5 w-3.5" /> Create action
          </Button>
        }
      />

      <Card className="flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-ink-100 text-ink-600">
            <ZapIcon className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className="text-[11.5px] font-medium">{enabled} actions enabled</p>
            <p className="text-[9.5px] text-ink-400">Plan limit: 8 per agent</p>
          </div>
        </div>
        <div className="flex flex-1 items-center gap-2 sm:max-w-[420px]">
          <div className="flex flex-1 items-center gap-2 rounded-lg border border-ink-200 px-2.5 py-1.5">
            <SearchIcon className="h-3.5 w-3.5 text-ink-400" />
            <Input
              placeholder="Search actions"
              className="w-full bg-transparent text-[10.5px] placeholder:text-ink-400 focus:outline-none h-auto border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
             />
          </div>
          <Button variant="outline" size="sm" className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 px-2 py-1.5 text-[10.5px] text-ink-600 h-auto">
            <FilterIcon className="h-3 w-3" /> Type
          </Button>
        </div>
      </Card>

      <div className="flex flex-wrap gap-1.5">
        {["All", "Support", "Commerce", "Scheduling", "Growth", "Custom"].map((t, i) => (
          <Button
            key={t}
            variant={i === 0 ? "default" : "outline"}
            size="sm"
            className={cn(
              "h-auto rounded-full border px-2.5 py-1 text-[10px] font-medium transition hover:bg-transparent",
              i === 0
                ? "border-ink-900 bg-ink-900 text-white"
                : "border-ink-200 bg-white text-ink-500 hover:border-ink-300"
            )}
          >
            {t}
          </Button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {actions.map((a) => (
          <Card
            key={a.name}
            className={cn(
              "group flex flex-col p-4 transition hover:shadow-lift",
              !a.enabled && "opacity-75"
            )}
          >
            <div className="flex items-start justify-between">
              <span className="grid h-8 min-w-8 place-items-center rounded-lg border border-ink-200 bg-[#FCFCFA] px-1.5 text-[10px] font-semibold text-ink-600">
                {glyph[a.icon] ?? a.icon.charAt(0).toUpperCase()}
              </span>
              <div className="flex items-center gap-2">
                <Toggle defaultOn={a.enabled} label={`Enable ${a.name}`} />
                <Button variant="ghost" size="sm" className="rounded p-0.5 text-ink-300 hover:text-ink-600 h-auto" aria-label="Action options">
                  <DotsIcon className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            <p className="mt-3 text-[12px] font-medium text-ink-900">{a.name}</p>
            <p className="mt-0.5 flex-1 text-[10.5px] leading-relaxed text-ink-500">{a.desc}</p>
            <div className="mt-3 flex items-center justify-between border-t border-ink-200/70 pt-2.5">
              <Badge tone={typeTone[a.type] ?? "neutral"}>{a.type}</Badge>
              <Button variant="ghost" size="sm" className="text-[10px] font-medium text-ink-500 group-hover:text-ink-900 h-auto">
                Configure →
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
