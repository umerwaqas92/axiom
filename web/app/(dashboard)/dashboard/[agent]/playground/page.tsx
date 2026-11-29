import Link from "next/link";
import { PlaygroundOverview } from "@/components/dashboard/playground-overview";
import { PlaygroundChat } from "@/components/dashboard/playground-chat";
import { PlaygroundTabs } from "@/components/dashboard/playground-tabs";
import { Button } from "@/components/ui/button";
export default async function PlaygroundPage({
  params,
}: {
  params: Promise<{ agent: string }>;
}) {
  const { agent } = await params;

  return (
    <div className="mx-auto max-w-[1180px] space-y-4">
      <PlaygroundTabs agent={agent} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.03em] text-ink-900">Playground</h1>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-500">
            Test the draft agent against its saved instructions and sources.
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="shrink-0">
          <Link href={`/dashboard/${agent}/channels`}>Manage channels</Link>
        </Button>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[340px_1fr]">
        <PlaygroundOverview key={`overview-${agent}`} agent={agent} />
        <PlaygroundChat key={agent} agent={agent} />
      </div>
    </div>
  );
}
