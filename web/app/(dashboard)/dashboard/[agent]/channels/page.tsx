import { Button } from "@/components/ui/button";
import { Badge, Card, PageHeader, cn } from "@/components/dashboard/ui";
import { Toggle } from "@/components/dashboard/toggle";
import {
  GlobeIcon,
  MailIcon,
  PhoneIcon,
  RadioIcon,
  SlackIcon,
  TicketIcon,
} from "@/components/dashboard/icons";

const channels = [
  { name: "Chat Bubble", desc: "Floating widget on your website.", status: "Live", icon: GlobeIcon, on: true },
  { name: "Help Page", desc: "Hosted help experience on your domain.", status: "Setup", icon: GlobeIcon, on: false },
  { name: "Center Stage", desc: "Full-focus chat centered over your site.", status: "Live", icon: GlobeIcon, on: true },
  { name: "Email", desc: "support@northwind.co · replies in thread.", status: "Live", icon: MailIcon, on: true },
  { name: "WhatsApp", desc: "Inbound messages, templates, catalog.", status: "Live", icon: PhoneIcon, on: true },
  { name: "Voice", desc: "Inbound calls with transfer to a human.", status: "Setup", icon: PhoneIcon, on: false },
  { name: "Messenger", desc: "Facebook Page direct messages.", status: "Setup", icon: RadioIcon, on: false },
  { name: "Instagram", desc: "Instagram direct messages.", status: "Setup", icon: RadioIcon, on: false },
  { name: "Slack", desc: "Internal knowledge agent for your team.", status: "Setup", icon: SlackIcon, on: false },
  { name: "Zendesk", desc: "Draft, auto-reply, or escalate tickets.", status: "Setup", icon: TicketIcon, on: false },
];

export default function ChannelsPage() {
  return (
    <div className="mx-auto max-w-[1100px] space-y-4">
      <PageHeader
        title="Channels"
        description="Deploy the same agent everywhere your customers are."
        actions={
          <Badge tone="success" className="px-2.5 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> 4 live
          </Badge>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {channels.map((c) => {
          const Icon = c.icon;
          const live = c.status === "Live";
          return (
            <Card key={c.name} className="flex flex-col p-4">
              <div className="flex items-start justify-between">
                <span
                  className={cn(
                    "grid h-9 w-9 place-items-center rounded-xl",
                    live ? "bg-ink-900 text-white" : "bg-ink-100 text-ink-500"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <Toggle defaultOn={c.on} label={`Enable ${c.name}`} />
              </div>
              <div className="mt-3 flex items-center gap-2">
                <p className="text-[12px] font-medium">{c.name}</p>
                <Badge tone={live ? "success" : "neutral"}>{c.status}</Badge>
              </div>
              <p className="mt-1 flex-1 text-[10.5px] leading-relaxed text-ink-500">{c.desc}</p>
              <div className="mt-3 flex items-center justify-between border-t border-ink-200/70 pt-2.5">
                <Button variant="ghost" size="sm" className="text-[10.5px] font-medium text-ink-600 hover:text-ink-900 h-auto">
                  {live ? "Manage" : "Set up"} →
                </Button>
                <span className="text-[9px] text-ink-400">
                  {live ? "2.4k messages" : "Not connected"}
                </span>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="p-4">
        <p className="text-[11.5px] font-medium">Deploy the Chat Bubble</p>
        <p className="mt-0.5 text-[10.5px] text-ink-500">
          Paste this before the closing body tag. It loads the widget and keeps your site
          fast.
        </p>
        <pre className="mt-2 overflow-x-auto rounded-xl border border-ink-200 bg-[#FCFCFA] p-3 font-mono text-[9.5px] leading-relaxed text-ink-600">
{`<script>
  window.axiom = window.axiom || function () {
    (axiom.q = axiom.q || []).push(arguments);
  };
  axiom("init", { agent: "agt_support_01" });
</script>
<script async src="https://cdn.axiom.co/widget.js"></script>`}
        </pre>
        <div className="mt-2 flex items-center gap-2">
          <Button variant="default" size="sm" className="rounded-lg bg-ink-900 px-2.5 py-1.5 text-[10px] font-medium text-white h-auto">
            Copy snippet
          </Button>
          <Button variant="outline" size="sm" className="rounded-lg border border-ink-200 px-2.5 py-1.5 text-[10px] text-ink-600 h-auto">
            Send to developer
          </Button>
        </div>
      </Card>
    </div>
  );
}
