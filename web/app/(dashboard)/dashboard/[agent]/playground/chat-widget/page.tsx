import { PlaygroundTabs } from "@/components/dashboard/playground-tabs";
import { WidgetSettings } from "@/components/dashboard/widget-settings";

export default async function ChatWidgetPage({
  params,
}: {
  params: Promise<{ agent: string }>;
}) {
  const { agent } = await params;
  return (
    <div className="mx-auto max-w-[1180px] space-y-4">
      <PlaygroundTabs agent={agent} />
      <WidgetSettings key={agent} agent={agent} />
    </div>
  );
}
