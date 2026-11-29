export type Agent = {
  id: string;
  name: string;
  role: string;
  status: "Live" | "Draft";
  synced: string;
  resolution: string;
  conversations: string;
  channels: string[];
  color: string;
};

export const agents: Agent[] = [
  {
    id: "support",
    name: "Support agent",
    role: "Customer support",
    status: "Live",
    synced: "2m ago",
    resolution: "87.4%",
    conversations: "1,247",
    channels: ["Web", "Email", "WhatsApp", "Voice"],
    color: "bg-accent",
  },
  {
    id: "sales",
    name: "Sales agent",
    role: "Lead qualification",
    status: "Live",
    synced: "18m ago",
    resolution: "72.1%",
    conversations: "486",
    channels: ["Web", "Email"],
    color: "bg-emerald-500",
  },
  {
    id: "guide",
    name: "Product guide",
    role: "Product guidance",
    status: "Draft",
    synced: "1h ago",
    resolution: "—",
    conversations: "0",
    channels: ["Web"],
    color: "bg-violet-500",
  },
];

export const sources = [
  { name: "help.axiom.co", type: "Website", size: "684 KB", status: "Synced", updated: "2m ago", meta: "84 pages" },
  { name: "Returns policy.pdf", type: "File", size: "12 KB", status: "Synced", updated: "2m ago", meta: "PDF" },
  { name: "Notion · Product", type: "Notion", size: "128 KB", status: "Synced", updated: "14m ago", meta: "22 pages" },
  { name: "Pricing Q&A", type: "Q&A", size: "3 KB", status: "Synced", updated: "1h ago", meta: "18 pairs" },
  { name: "Zendesk resolved tickets", type: "Tickets", size: "1.1 MB", status: "Training", updated: "—", meta: "1,204 tickets" },
  { name: "Onboarding checklist.docx", type: "File", size: "8 KB", status: "Synced", updated: "3h ago", meta: "DOCX" },
];

export const actions = [
  { name: "Escalations", desc: "Create a support ticket when a customer needs a human.", type: "Support", enabled: true, icon: "ticket" },
  { name: "Chatbase live chat", desc: "Hand off to a human in the Helpdesk without dropping the thread.", type: "Support", enabled: true, icon: "chat" },
  { name: "Shopify", desc: "Look up orders, manage the cart, and start returns.", type: "Commerce", enabled: true, icon: "shop" },
  { name: "Stripe", desc: "Show invoices, subscriptions, and billing details.", type: "Commerce", enabled: true, icon: "stripe" },
  { name: "Collect leads", desc: "Capture contact details as a lead.", type: "Growth", enabled: false, icon: "user" },
  { name: "Cal.com", desc: "Check availability and book meetings in chat.", type: "Scheduling", enabled: true, icon: "cal" },
  { name: "Slack notifications", desc: "Notify a channel when a conversation needs attention.", type: "Ops", enabled: false, icon: "slack" },
  { name: "Web search", desc: "Answer with live information beyond your sources.", type: "Research", enabled: false, icon: "globe" },
  { name: "Custom API", desc: "Call your own endpoint and render a widget.", type: "Custom", enabled: true, icon: "code" },
];

export const procedures = [
  {
    name: "Order return & refund",
    desc: "Verify eligibility, create the return, and confirm the refund.",
    status: "Active",
    runs: "324",
    steps: ["Ask for order number or email", "Look up the order in Shopify", "Check the return window", "Create the return and refund"],
  },
  {
    name: "Cancel subscription",
    desc: "Handle cancellations, capture the reason, and offer alternatives.",
    status: "Active",
    runs: "118",
    steps: ["Confirm the account", "Capture cancellation reason", "Offer a pause or downgrade", "Process cancellation"],
  },
  {
    name: "Troubleshoot login",
    desc: "Walk through password reset and verify the account.",
    status: "Active",
    runs: "206",
    steps: ["Confirm the email", "Send a reset link", "Check for SSO", "Escalate if still blocked"],
  },
  {
    name: "Upgrade plan",
    desc: "Compare plans, apply proration, and confirm the change.",
    status: "Draft",
    runs: "0",
    steps: ["Identify current plan", "Recommend a plan", "Show proration", "Confirm upgrade"],
  },
];

export const conversations = [
  {
    id: "c1",
    name: "Maya Chen",
    email: "maya@northwind.co",
    channel: "Chat",
    time: "2m",
    status: "Resolved",
    preview: "My headphones arrived damaged. Can I return them?",
    messages: [
      { role: "user", text: "My headphones arrived damaged. Can I return them?" },
      { role: "agent", text: "I'm sorry about that. I found order #10482 — it was delivered yesterday and is within the 30-day window. Would you like a refund or a replacement?" },
      { role: "user", text: "A refund, please." },
      { role: "agent", text: "Done. I've created the return and issued the refund. You'll see it in 3–5 business days. The label is in your email." },
    ],
    actions: ["shopify.lookup_order", "shopify.create_return", "stripe.refund"],
    sentiment: "Positive",
    resolution: "Resolved by AI",
  },
  {
    id: "c2",
    name: "Daniel Okafor",
    email: "daniel@lumen.io",
    channel: "Email",
    time: "18m",
    status: "Escalated",
    preview: "We were charged twice for the annual plan.",
    messages: [
      { role: "user", text: "We were charged twice for the annual plan. Invoice INV-2091 and INV-2092." },
      { role: "agent", text: "I can see both invoices on the account. Let me confirm the duplicate with billing — one moment." },
      { role: "agent", text: "I've opened a ticket with the billing team and attached both invoices. You'll hear back within one business day." },
    ],
    actions: ["stripe.get_invoices", "escalate"],
    sentiment: "Negative",
    resolution: "Escalated",
  },
  {
    id: "c3",
    name: "Sofia Almeida",
    email: "sofia@atlas.dev",
    channel: "WhatsApp",
    time: "41m",
    status: "Resolved",
    preview: "Do you support Portuguese?",
    messages: [
      { role: "user", text: "Vocês falam português?" },
      { role: "agent", text: "Sim! Posso ajudar em português. Como posso ajudar hoje?" },
      { role: "user", text: "Quero saber se o plano Growth inclui voz." },
      { role: "agent", text: "Inclui sim — voz, WhatsApp, Slack e Helpdesk estão no Growth, com assentos ilimitados." },
    ],
    actions: [],
    sentiment: "Positive",
    resolution: "Resolved by AI",
  },
  {
    id: "c4",
    name: "Tom Nguyen",
    email: "tom@verve.app",
    channel: "Chat",
    time: "1h",
    status: "Open",
    preview: "Can I freeze my membership for August?",
    messages: [
      { role: "user", text: "Can I freeze my membership for August?" },
      { role: "agent", text: "Yes — I can freeze it for up to 60 days at no charge. Want me to start it on August 1?" },
      { role: "user", text: "Yes please." },
    ],
    actions: ["custom.freeze_membership"],
    sentiment: "Neutral",
    resolution: "In progress",
  },
];

export const contacts = [
  { name: "Maya Chen", email: "maya@northwind.co", external: "user-001", phone: "+1 555 010 2233", plan: "Pro", conversations: 12 },
  { name: "Daniel Okafor", email: "daniel@lumen.io", external: "user-002", phone: "+44 20 7946 0912", plan: "Enterprise", conversations: 8 },
  { name: "Sofia Almeida", email: "sofia@atlas.dev", external: "user-003", phone: "+55 11 91234 5678", plan: "Growth", conversations: 5 },
  { name: "Tom Nguyen", email: "tom@verve.app", external: "user-004", phone: "+1 555 014 8890", plan: "Starter", conversations: 3 },
  { name: "Priya Patel", email: "priya@kite.co", external: "user-005", phone: "+91 98765 43210", plan: "Pro", conversations: 9 },
  { name: "Lucas Meyer", email: "lucas@odeon.de", external: "user-006", phone: "+49 30 1234 5678", plan: "Growth", conversations: 2 },
];

export const tests = [
  { name: "Return within window", status: "Passing", pass: "96%", runs: 24, last: "12m ago" },
  { name: "Return outside window", status: "Passing", pass: "100%", runs: 12, last: "12m ago" },
  { name: "Duplicate charge escalation", status: "Needs review", pass: "78%", runs: 18, last: "1h ago" },
  { name: "Portuguese language switch", status: "Passing", pass: "92%", runs: 12, last: "3h ago" },
  { name: "Angry customer handoff", status: "Passing", pass: "88%", runs: 16, last: "1d ago" },
];

export const tickets = [
  { id: "4821", subject: "Duplicate charge on annual plan", requester: "Daniel Okafor", status: "New", priority: "High", updated: "8m", assignee: "Unassigned" },
  { id: "4820", subject: "Refund for damaged headphones", requester: "Maya Chen", status: "Open", priority: "Normal", updated: "22m", assignee: "Alex R." },
  { id: "4819", subject: "SSO login loop", requester: "Priya Patel", status: "On hold", priority: "Urgent", updated: "1h", assignee: "Sam K." },
  { id: "4818", subject: "Upgrade proration question", requester: "Tom Nguyen", status: "Open", priority: "Low", updated: "2h", assignee: "You" },
  { id: "4817", subject: "Invoice copy for accounting", requester: "Sofia Almeida", status: "Solved", priority: "Normal", updated: "3h", assignee: "Alex R." },
];

export const analytics = {
  resolution: "87.4%",
  conversations: "1,247",
  messages: "8,932",
  csat: "4.8/5",
  escalation: "12.6%",
  firstReply: "41s",
  daily: [
    { day: "Mon", value: 52 },
    { day: "Tue", value: 68 },
    { day: "Wed", value: 61 },
    { day: "Thu", value: 79 },
    { day: "Fri", value: 88 },
    { day: "Sat", value: 46 },
    { day: "Sun", value: 39 },
  ],
  topics: [
    { name: "Returns and refunds", count: 312, pct: 86 },
    { name: "Order status", count: 241, pct: 66 },
    { name: "Billing and invoices", count: 188, pct: 52 },
    { name: "Account access", count: 129, pct: 35 },
    { name: "Product compatibility", count: 84, pct: 23 },
  ],
  actions: [
    { name: "shopify.lookup_order", calls: 486, success: "99.2%" },
    { name: "shopify.create_return", calls: 212, success: "97.6%" },
    { name: "stripe.refund", calls: 118, success: "100%" },
    { name: "escalate", calls: 84, success: "100%" },
    { name: "cal.book_slot", calls: 61, success: "95.1%" },
  ],
};
