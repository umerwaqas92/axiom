import { Button } from "@/components/ui/button";
import { Badge, Card, PageHeader } from "@/components/dashboard/ui";

const groups = [
  {
    title: "Helpdesk & CRM",
    items: [
      ["Zendesk", "Escalate tickets and sync replies.", true],
      ["Intercom", "Escalate to the inbox your team uses.", false],
      ["HubSpot", "Create tickets and write to the record.", false],
      ["Salesforce", "Cases, live handoff, and past-ticket training.", false],
      ["Linear", "Create issues from Helpdesk tickets.", false],
    ],
  },
  {
    title: "Commerce",
    items: [
      ["Shopify", "Orders, carts, returns, and exchanges.", true],
      ["Stripe", "Invoices, subscriptions, and refunds.", true],
    ],
  },
  {
    title: "Messaging",
    items: [
      ["WhatsApp", "Inbound messages and approved templates.", true],
      ["Slack", "Internal knowledge agent for your team.", false],
      ["Messenger", "Facebook Page direct messages.", false],
      ["Instagram", "Instagram direct messages.", false],
      ["Email", "Reply from your own domain.", true],
    ],
  },
  {
    title: "Scheduling & voice",
    items: [
      ["Cal.com", "Check availability and book slots.", true],
      ["Calendly", "Offer times and finish on Calendly.", false],
      ["Twilio", "Inbound phone calls with transfer.", false],
      ["SIP trunk", "Bring a number you already own.", false],
    ],
  },
];

export default function IntegrationsPage() {
  const connected = groups.flatMap((g) => g.items).filter((i) => i[2]).length;

  return (
    <div className="mx-auto max-w-[1100px] space-y-4">
      <PageHeader
        title="Integrations"
        description="Connect systems so the agent can read, act, and hand off."
        actions={<Badge tone="success">{connected} connected</Badge>}
      />

      <Card className="flex flex-col items-start justify-between gap-3 p-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-[11.5px] font-medium">Build a custom integration</p>
          <p className="mt-0.5 text-[10.5px] text-ink-500">
            Custom Actions call your API, run client-side code, or render a widget.
          </p>
        </div>
        <Button variant="default" size="sm" className="shrink-0 rounded-lg bg-ink-900 px-3 py-1.5 text-[10.5px] font-medium text-white h-auto">
          Create action
        </Button>
      </Card>

      {groups.map((group) => (
        <div key={group.title}>
          <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-ink-400">
            {group.title}
          </p>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {group.items.map(([name, desc, on]) => (
              <Card key={name as string} className="flex items-start gap-3 p-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-ink-200 bg-[#FCFCFA] text-[10px] font-semibold text-ink-600">
                  {(name as string).charAt(0)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="text-[11px] font-medium">{name as string}</p>
                    {on && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}
                  </div>
                  <p className="mt-0.5 text-[9.5px] leading-relaxed text-ink-500">{desc as string}</p>
                </div>
                <Button
                  variant={on ? "outline" : "default"}
                  size="sm"
                  className={`h-auto shrink-0 rounded-md px-2 py-1 text-[9px] font-medium ${
                    on
                      ? "border-ink-200 text-ink-500 hover:border-ink-300"
                      : "border-ink-900 bg-ink-900 text-white"
                  }`}
                >
                  {on ? "Manage" : "Connect"}
                </Button>
              </Card>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
