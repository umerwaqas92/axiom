import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { Button } from "@/components/ui/button";
import { CheckCircle, FlaskIcon, PlayIcon, PlusIcon } from "@/components/dashboard/icons";
import { Badge, Card, Meter, PageHeader, Stat } from "@/components/dashboard/ui";
import { tests } from "@/lib/mock";

export default function TestsPage() {
  return (
    <div className="mx-auto max-w-[1100px] space-y-4">
      <PageHeader
        title="Tests"
        description="Simulated customers, graded automatically before you publish."
        actions={
          <Button variant="default" size="sm" className="inline-flex items-center gap-1.5 rounded-lg bg-ink-900 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-ink-800 h-auto">
            <PlusIcon className="h-3.5 w-3.5" /> Create test
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Pass rate" value="91.4%" trend="+4.2%" tone="success" hint="last 24 runs" />
        <Stat label="Tests" value="5 / 50" hint="per agent limit" />
        <Stat label="Test credits" value="428 / 500" hint="resets Dec 1" />
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-ink-200/80 px-4 py-2.5">
          <p className="text-[11.5px] font-medium">All tests</p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="rounded-lg border border-ink-200 px-2 py-1 text-[10px] text-ink-500 h-auto">
              All statuses
            </Button>
            <Button variant="outline" size="sm" className="inline-flex items-center gap-1 rounded-lg border border-ink-200 px-2 py-1 text-[10px] text-ink-500 h-auto">
              <PlayIcon className="h-3 w-3" /> Run all
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table className="w-full min-w-[680px] text-left">
            <TableHeader>
              <TableRow className="border-b border-ink-200/70 text-[9px] uppercase tracking-[0.1em] text-ink-400">
                <TableHead className="px-4 py-2 font-medium">Test</TableHead>
                <TableHead className="px-3 py-2 font-medium">Status</TableHead>
                <TableHead className="px-3 py-2 font-medium">Pass rate</TableHead>
                <TableHead className="px-3 py-2 font-medium">Runs</TableHead>
                <TableHead className="px-3 py-2 font-medium">Last run</TableHead>
                <TableHead className="px-3 py-2" />
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-ink-200/60">
              {tests.map((t) => (
                <TableRow key={t.name} className="hover:bg-ink-50/50">
                  <TableCell className="px-4 py-3">
                    <p className="text-[11px] font-medium">{t.name}</p>
                    <p className="text-[9px] text-ink-400">2 assertions · expected actions</p>
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <Badge tone={t.status === "Passing" ? "success" : "warning"}>
                      {t.status === "Passing" ? (
                        <CheckCircle className="h-2.5 w-2.5" />
                      ) : (
                        <span className="h-1 w-1 rounded-full bg-amber-500" />
                      )}
                      {t.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <span className="w-8 text-[10.5px] font-medium">{t.pass}</span>
                      <Meter value={parseInt(t.pass)} className="w-16" />
                    </div>
                  </TableCell>
                  <TableCell className="px-3 py-3 text-[10.5px] text-ink-500">{t.runs}</TableCell>
                  <TableCell className="px-3 py-3 text-[10.5px] text-ink-400">{t.last}</TableCell>
                  <TableCell className="px-3 py-3 text-right">
                    <Button variant="outline" size="sm" className="rounded-lg border border-ink-200 px-2 py-1 text-[9.5px] text-ink-500 hover:border-ink-300 h-auto">
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        <Card className="flex items-start gap-3 p-4">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
            <FlaskIcon className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[11.5px] font-medium">How a test runs</p>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-500">
              A simulated customer talks to the agent using its real instructions, sources,
              actions, and procedures. A judge model grades the transcript.
            </p>
          </div>
        </Card>
        <Card className="flex items-start gap-3 p-4">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-600">
            <span className="text-[11px] font-semibold">!</span>
          </span>
          <div>
            <p className="text-[11.5px] font-medium">1 test needs review</p>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-500">
              “Duplicate charge escalation” dropped to 78%. It called Stripe before
              verifying the customer. Review the transcript.
            </p>
            <Button variant="ghost" size="sm" className="mt-2 text-[10.5px] font-medium text-ink-700 hover:underline h-auto">
              Open transcript →
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
