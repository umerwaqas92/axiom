"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bot,
  Briefcase,
  CalendarDays,
  Check,
  CheckCircle2,
  Cloud,
  CreditCard,
  FileText,
  Globe,
  Headphones,
  HelpCircle,
  Inbox,
  Info,
  LifeBuoy,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquare,
  MessagesSquare,
  Monitor,
  Phone,
  Plus,
  ShoppingBag,
  Sparkles,
  Upload,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";

import { LogoMark } from "@/components/icons";
import {
  Panel,
  PanelContent,
  PanelDescription,
  PanelFooter,
  PanelHeader,
  PanelTitle,
} from "@/components/dashboard/panel";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Agent = {
  id: string;
  name: string;
  role: string;
  status: "live" | "draft";
};

type Source = {
  id: string;
  kind: "text" | "qa" | "file" | "website";
  name: string;
  chunks: number;
  index_error: string;
  indexed_at: string | null;
};

type Instructions = {
  instructions: string;
  guardrails: string;
  temperature: number;
};

type SourceDraft = {
  kind: Source["kind"];
  name: string;
  content: string;
  answer?: string;
};

const steps = ["About you", "Company", "Knowledge", "Instructions", "Tools", "Deploy"] as const;
const roles = ["Customer support", "Lead qualification", "Product guidance"];

const referralSources = [
  "Google search",
  "ChatGPT / Claude / other AI",
  "Friend or colleague",
  "Another website using Axiom",
  "LinkedIn",
  "X",
  "Reddit",
  "YouTube",
  "Course or training",
  "Other",
];

const companySizes = [
  "Startup (1-9)",
  "Small business (10-49)",
  "Mid-market (50-499)",
  "Enterprise (500+)",
];

const testimonials = [
  {
    company: "NORTHWIND",
    quote:
      "Half of our inbound questions never reach the team now. The agent resolves them, and the ones that do reach us arrive with the full story.",
    name: "Maya Chen",
    role: "VP Customer Experience",
  },
  {
    company: "LUMEN",
    quote:
      "We replaced three tools with one agent. The procedures alone removed the guesswork from every refund conversation.",
    name: "Daniel Okafor",
    role: "Head of Support",
  },
  {
    company: "ATLAS",
    quote:
      "It answers in the customer's language and hands off in ours. Our CSAT went up before we finished the rollout.",
    name: "Sofia Almeida",
    role: "Director of Operations",
  },
  {
    company: "VERVE",
    quote:
      "The setup took an afternoon, not a quarter. Our team finally spends its time on the conversations that need a person.",
    name: "Priya Raman",
    role: "Support Lead",
  },
  {
    company: "KITE",
    quote:
      "Every handoff arrives with the transcript and the customer's history. That alone changed how our team works.",
    name: "Tomás Ortega",
    role: "Chief Operating Officer",
  },
];

const logos = [
  "Northwind",
  "Lumen",
  "Atlas",
  "Verve",
  "Kite",
  "Odeon",
  "Halcyon",
  "Meridian",
  "Cobalt",
  "Arbor",
];

const channels: { name: string; icon: LucideIcon; available: boolean }[] = [
  { name: "Chat bubble", icon: MessageCircle, available: true },
  { name: "Agent page", icon: Globe, available: true },
  { name: "Center Stage", icon: Monitor, available: false },
  { name: "Email", icon: Mail, available: false },
  { name: "WhatsApp", icon: MessagesSquare, available: false },
  { name: "Slack", icon: Zap, available: false },
  { name: "Zendesk", icon: HelpCircle, available: false },
  { name: "Shopify", icon: ShoppingBag, available: false },
  { name: "Phone", icon: Phone, available: false },
];

const actionTools: { name: string; icon: LucideIcon }[] = [
  { name: "Stripe", icon: CreditCard },
  { name: "Shopify", icon: ShoppingBag },
  { name: "Cal.com", icon: CalendarDays },
  { name: "Calendly", icon: CalendarDays },
  { name: "Slack", icon: Zap },
  { name: "Twilio", icon: Phone },
];

const helpdeskTools: { name: string; icon: LucideIcon }[] = [
  { name: "Axiom", icon: Bot },
  { name: "Zendesk", icon: Headphones },
  { name: "Salesforce", icon: Cloud },
  { name: "Intercom", icon: MessageCircle },
  { name: "HubSpot", icon: Users },
  { name: "Freshdesk", icon: LifeBuoy },
  { name: "Freshchat", icon: MessageSquare },
  { name: "Zoho Desk", icon: Inbox },
  { name: "Help Scout", icon: HelpCircle },
  { name: "Gorgias", icon: Sparkles },
  { name: "Odoo", icon: Briefcase },
];

const defaultInstructions = (name: string) => `You are ${name}, a customer experience agent.

Answer questions clearly and concisely using the knowledge you have been given.
If the answer is not in your knowledge, say so and offer to connect the customer
with a human. Never invent order numbers, prices, or policy details.`;

function sourceLabel(kind: Source["kind"]) {
  if (kind === "website") return "Website";
  if (kind === "qa") return "Q&A";
  if (kind === "file") return "File";
  return "Text";
}

function hostOf(value: string) {
  return value
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
}

export default function OnboardingPage() {
  const router = useRouter();
  const { workspace } = useAuth();

  const [step, setStep] = useState(0);
  const [referral, setReferral] = useState("");
  const [companySize, setCompanySize] = useState("");
  const [agentID, setAgentID] = useState("");
  const [agentName, setAgentName] = useState("Support agent");
  const [role, setRole] = useState(roles[0]);

  const [url, setUrl] = useState("");
  const [sources, setSources] = useState<Source[]>([]);
  const [instructions, setInstructions] = useState(defaultInstructions("your agent"));
  const [guardrails, setGuardrails] = useState("");
  const [temperature, setTemperature] = useState(0.3);
  const [selectedChannels, setSelectedChannels] = useState<string[]>(["Chat bubble"]);
  const [selectedTools, setSelectedTools] = useState<string[]>([]);

  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [published, setPublished] = useState(false);
  const [chatKey, setChatKey] = useState("");
  const [error, setError] = useState("");

  const [sheetOpen, setSheetOpen] = useState(false);
  const [testOpen, setTestOpen] = useState(false);
  const [sheetTab, setSheetTab] = useState("text");
  const [textName, setTextName] = useState("");
  const [textBody, setTextBody] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");

  const creating = useRef(false);
  const base = workspace ? `/v1/workspaces/${workspace.id}` : "";

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("agent");
    const name = params.get("name");
    if (id) setAgentID(id);
    if (name) {
      setAgentName(name);
      setInstructions(defaultInstructions(name));
    }
  }, []);

  useEffect(() => {
    if (!workspace || !agentID) return;
    let active = true;
    setLoading(true);
    const path = `/v1/workspaces/${workspace.id}/agents/${agentID}`;

    Promise.all([
      api<Agent>(path),
      api<Instructions>(`${path}/instructions`),
      api<{ sources: Source[] }>(`${path}/sources`),
    ])
      .then(([agent, saved, knowledge]) => {
        if (!active) return;
        setAgentName(agent.name);
        setRole(agent.role || roles[0]);
        setInstructions(saved.instructions || defaultInstructions(agent.name));
        setGuardrails(saved.guardrails || "");
        setTemperature(saved.temperature ?? 0.3);
        setSources(knowledge.sources || []);
        setError("");
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load this agent");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [workspace?.id, agentID]);

  async function ensureAgent(): Promise<string | null> {
    if (agentID) return agentID;
    if (!workspace) {
      setError("Sign in to save this agent.");
      return null;
    }
    if (creating.current) return null;
    creating.current = true;
    try {
      const created = await api<Agent>(`${base}/agents`, {
        method: "POST",
        body: JSON.stringify({ name: agentName.trim() || "Support agent", role }),
      });
      setAgentID(created.id);
      return created.id;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the agent");
      return null;
    } finally {
      creating.current = false;
    }
  }

  async function createSource(draft: SourceDraft): Promise<boolean> {
    if (!workspace) {
      setError("Sign in to add knowledge.");
      return false;
    }
    setAdding(true);
    setError("");
    try {
      const id = await ensureAgent();
      if (!id) return false;
      const created = await api<Source>(`${base}/agents/${id}/sources`, {
        method: "POST",
        body: JSON.stringify(draft),
      });
      setSources((current) => [created, ...current]);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add that source");
      return false;
    } finally {
      setAdding(false);
    }
  }

  async function addWebsite(): Promise<boolean> {
    const host = hostOf(url);
    if (!host) return false;
    const ok = await createSource({
      kind: "website",
      name: host,
      content: `https://${host}`,
    });
    if (ok) setUrl("");
    return ok;
  }

  async function addText() {
    if (!textBody.trim()) {
      setError("Add some text to index.");
      return;
    }
    const ok = await createSource({
      kind: "text",
      name: textName.trim() || "Text snippet",
      content: textBody.trim(),
    });
    if (ok) {
      setTextName("");
      setTextBody("");
      setSheetOpen(false);
    }
  }

  async function addQAPair() {
    if (!question.trim() || !answer.trim()) {
      setError("Add both a question and an answer.");
      return;
    }
    const ok = await createSource({
      kind: "qa",
      name: textName.trim() || question.trim().slice(0, 80),
      content: question.trim(),
      answer: answer.trim(),
    });
    if (ok) {
      setTextName("");
      setQuestion("");
      setAnswer("");
      setSheetOpen(false);
    }
  }

  function toggleChannel(name: string) {
    setSelectedChannels((current) =>
      current.includes(name) ? current.filter((item) => item !== name) : [...current, name]
    );
  }

  function toggleTool(name: string) {
    setSelectedTools((current) =>
      current.includes(name) ? current.filter((item) => item !== name) : [...current, name]
    );
  }

  async function next() {
    setError("");
    if (step === 2) {
      if (!sources.length && !url.trim()) {
        setError("Add a website URL or upload a source to continue.");
        return;
      }
      if (url.trim()) {
        const ok = await addWebsite();
        if (!ok) return;
      }
    }
    if (step === 3 && !instructions.trim()) {
      setError("Write a short instruction so your agent knows how to behave.");
      return;
    }
    if (step === 5 && !selectedChannels.length) {
      setError("Choose at least one channel.");
      return;
    }
    setStep((current) => Math.min(current + 1, 6));
  }

  async function askAgent(question: string, conversationID?: string) {
    const id = await ensureAgent();
    if (!id || !base) throw new Error("Sign in to test this agent.");
    await api(`${base}/agents/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ name: agentName.trim() || "Support agent", role }),
    });
    await api(`${base}/agents/${id}/instructions`, {
      method: "PUT",
      body: JSON.stringify({ instructions, guardrails, temperature }),
    });
    return api<{ reply: string; sources: { name: string }[]; conversation_id: string }>(
      `${base}/agents/${id}/playground/messages`,
      {
        method: "POST",
        body: JSON.stringify({
          messages: [{ role: "user", content: question }],
          ...(conversationID ? { conversation_id: conversationID } : {}),
        }),
      }
    );
  }

  async function launch() {
    if (launching) return;
    setLaunching(true);
    setError("");
    try {
      window.localStorage.setItem(
        "axiom.onboarding",
        JSON.stringify({ referral, companySize, tools: selectedTools })
      );
    } catch {
      // Private mode can block storage; the survey is optional.
    }
    try {
      const id = await ensureAgent();
      if (!id || !base) throw new Error("Sign in to publish this agent.");
      await api(`${base}/agents/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ name: agentName.trim() || "Support agent", role }),
      });
      await api(`${base}/agents/${id}/instructions`, {
        method: "PUT",
        body: JSON.stringify({ instructions, guardrails, temperature }),
      });
      await api(`${base}/agents/${id}/publish`, { method: "POST" });
      if (selectedChannels.includes("Chat bubble") || selectedChannels.includes("Agent page")) {
        const link = await api<{ key: string }>(`${base}/agents/${id}/channels/chat-link`, {
          method: "PUT",
          body: JSON.stringify({ enabled: true }),
        });
        setChatKey(link.key);
      }
      setPublished(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not publish the agent");
    } finally {
      setLaunching(false);
    }
  }

  if (published) {
    return (
      <Shell step={0} showSteps={false}>
        <SuccessView
          agentName={agentName}
          agentID={agentID}
          chatKey={chatKey}
          sources={sources.length}
          channels={selectedChannels}
          onDashboard={() => router.push("/dashboard")}
        />
      </Shell>
    );
  }

  if (step === 6) {
    return (
      <LaunchView
        agentName={agentName}
        instructions={instructions}
        sources={sources}
        channels={selectedChannels}
        launching={launching}
        error={error}
        onBack={() => setStep(5)}
        onLaunch={launch}
        onAsk={askAgent}
      />
    );
  }

  const canContinue =
    step === 0
      ? Boolean(referral)
      : step === 1
      ? Boolean(companySize)
      : step === 2
      ? sources.length > 0 || Boolean(url.trim())
      : step === 3
      ? Boolean(instructions.trim())
      : step === 5
      ? selectedChannels.length > 0
      : true;

  const widgetPreview =
    step === 5 && selectedChannels.includes("Chat bubble") ? agentName : undefined;

  return (
    <Shell
      step={step}
      showSteps
      widget={widgetPreview}
      onSkip={() => router.push("/dashboard")}
      onTest={() => setTestOpen(true)}
      footer={
        <>
          {error && (
            <Alert variant="destructive" className="mb-3 border-red-200 bg-red-50 py-2.5">
              <AlertDescription className="text-[12px]">{error}</AlertDescription>
            </Alert>
          )}
          <div className={cn("flex items-center gap-2", step === 0 && "justify-end")}>
            {step > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep((current) => Math.max(0, current - 1))}
                className="h-10 shrink-0 rounded-lg border-ink-200 bg-white px-4 text-[13px] font-medium text-ink-700 shadow-sm hover:bg-white"
              >
                Back
              </Button>
            )}
            <Button
              type="button"
              onClick={() => void next()}
              disabled={!canContinue || adding || loading}
              className="h-10 flex-1 rounded-lg bg-ink-900 text-[13px] font-medium text-white shadow-[inset_0_-1.5px_0_rgba(0,0,0,0.04)] hover:bg-ink-800"
            >
              {adding && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Continue
            </Button>
          </div>
          <Footer />
        </>
      }
    >
      <div className="flex flex-1 flex-col pt-12">
        {step === 0 && (
          <section>
            <h1 className="text-[28px] font-semibold leading-[1.3] tracking-[-0.02em] text-ink-900">
              How did you hear about us?
            </h1>
            <div className="mt-7 flex flex-wrap gap-2" role="group" aria-label="Referral sources">
              {referralSources.map((item) => (
                <ChoiceChip
                  key={item}
                  selected={referral === item}
                  onClick={() => setReferral(item)}
                >
                  {item}
                </ChoiceChip>
              ))}
            </div>
          </section>
        )}

        {step === 1 && (
          <section>
            <h1 className="text-[28px] font-semibold leading-[1.3] tracking-[-0.02em] text-ink-900">
              What&apos;s your company size?
            </h1>
            <div className="mt-7 flex flex-wrap gap-2" role="group" aria-label="Company size">
              {companySizes.map((item) => (
                <ChoiceChip
                  key={item}
                  selected={companySize === item}
                  onClick={() => setCompanySize(item)}
                >
                  {item}
                </ChoiceChip>
              ))}
            </div>
          </section>
        )}

        {step === 2 && (
          <section>
            <h1 className="text-[28px] font-semibold leading-[1.3] tracking-[-0.02em] text-ink-900">
              How would you like to train your AI Agent?
            </h1>

            <div className="mt-7">
              <Label htmlFor="website" className="text-[12.5px] font-medium text-ink-800">
                Your website (recommended)
              </Label>
              <div className="mt-2 flex overflow-hidden rounded-lg border border-ink-200 bg-white shadow-sm focus-within:border-ink-400 focus-within:ring-2 focus-within:ring-brand/15">
                <span className="flex items-center border-r border-ink-200 bg-ink-50 px-3 text-[12.5px] text-ink-400">
                  https://
                </span>
                <Input
                  id="website"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void addWebsite();
                    }
                  }}
                  placeholder="www.example.com"
                  autoComplete="url"
                  disabled={adding}
                  className="h-10 border-0 bg-transparent px-3 text-[13px] shadow-none focus-visible:ring-0"
                />
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => void addWebsite()}
                  disabled={adding || !url.trim()}
                  className="h-10 shrink-0 rounded-none px-3 text-[12px] font-medium text-ink-600 hover:bg-ink-50"
                >
                  {adding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                  Add
                </Button>
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-[12px] text-ink-400">
                <Info className="h-3.5 w-3.5" />
                We&apos;ll extract info from all pages in this domain to train your AI Agent.
              </p>
            </div>

            <div className="mt-6">
              <p className="text-[12.5px] font-medium text-ink-800">Other sources</p>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSheetOpen(true)}
                className="mt-2 h-10 w-full justify-start gap-2 rounded-lg border-dashed border-ink-300 bg-white px-3 text-[12.5px] font-normal text-ink-600 shadow-none hover:border-ink-400 hover:bg-ink-50/50"
              >
                <HelpCircle className="h-3.5 w-3.5 text-ink-400" />
                <FileText className="h-3.5 w-3.5 text-ink-400" />
                Add Notion, Files, Text and more
              </Button>
            </div>

            {sources.length > 0 && (
              <div className="mt-5 space-y-2">
                {sources.map((source) => (
                  <div
                    key={source.id}
                    className="flex items-center gap-2.5 rounded-lg border border-ink-200 bg-white px-3 py-2.5"
                  >
                    <span className="grid h-7 w-7 place-items-center rounded-md bg-ink-100 text-ink-500">
                      <SourceIcon kind={source.kind} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium text-ink-800">
                        {source.name}
                      </p>
                      <p className="text-[10.5px] text-ink-400">
                        {sourceLabel(source.kind)}
                        {source.chunks ? ` · ${source.chunks} chunks` : ""}
                      </p>
                    </div>
                    {source.index_error ? (
                      <Badge
                        variant="outline"
                        className="border-amber-200 bg-amber-50 text-[10px] font-medium text-amber-700"
                      >
                        Needs attention
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="gap-1 border-emerald-200 bg-emerald-50 text-[10px] font-medium text-emerald-700"
                      >
                        <Check className="h-2.5 w-2.5" /> Ready
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}

            {sources.length === 0 && (
              <p className="mt-5 rounded-lg border border-dashed border-ink-200 px-3 py-4 text-center text-[11.5px] text-ink-400">
                No knowledge yet. Add a URL above, or pick another source.
              </p>
            )}
          </section>
        )}

        {step === 3 && (
          <section>
            <h1 className="text-[28px] font-semibold leading-[1.3] tracking-[-0.02em] text-ink-900">
              Customize your agent&apos;s personality
            </h1>

            <div className="mt-7">
              <Label htmlFor="instructions" className="text-[12.5px] font-medium text-ink-800">
                What will your agent do?
              </Label>
              <div className="mt-2 overflow-hidden rounded-lg border border-ink-200 bg-white shadow-sm focus-within:border-ink-400 focus-within:ring-2 focus-within:ring-brand/15">
                <Textarea
                  id="instructions"
                  value={instructions}
                  onChange={(event) => setInstructions(event.target.value)}
                  rows={12}
                  maxLength={30000}
                  className="min-h-[344px] resize-none rounded-none border-0 bg-white p-4 text-[13px] leading-relaxed text-ink-800 shadow-none focus-visible:ring-0"
                />
                <div className="flex items-center justify-end border-t border-ink-100 bg-ink-50/60 px-2 py-2">
                  <Select value={role} onValueChange={setRole}>
                    <SelectTrigger
                      aria-label="Agent role"
                      className="h-8 w-auto gap-1.5 rounded-full border-ink-200 bg-white px-3 text-[11.5px] font-medium text-ink-700 shadow-sm"
                    >
                      <MessagesSquare className="h-3.5 w-3.5 text-ink-400" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="end">
                      {roles.map((item) => (
                        <SelectItem key={item} value={item}>
                          {item}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </section>
        )}

        {step === 4 && (
          <section>
            <h1 className="text-[28px] font-semibold leading-[1.3] tracking-[-0.02em] text-ink-900">
              Select the tools in your tech stack
            </h1>
            <p className="mt-2 text-[13px] text-ink-500">
              We&apos;ll note it down and walk you through how to integrate them later.
            </p>

            <div className="mt-6">
              <p className="text-[12.5px] font-medium text-ink-800">Actions</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {actionTools.map((tool) => (
                  <ToolChip
                    key={tool.name}
                    tool={tool}
                    selected={selectedTools.includes(tool.name)}
                    onClick={() => toggleTool(tool.name)}
                  />
                ))}
              </div>
            </div>

            <div className="mt-5">
              <p className="text-[12.5px] font-medium text-ink-800">Helpdesk tools</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {helpdeskTools.map((tool) => (
                  <ToolChip
                    key={tool.name}
                    tool={tool}
                    selected={selectedTools.includes(tool.name)}
                    onClick={() => toggleTool(tool.name)}
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {step === 5 && (
          <section>
            <h1 className="text-[28px] font-semibold leading-[1.3] tracking-[-0.02em] text-ink-900">
              Where will you be deploying your AI agents?
            </h1>

            <div className="mt-7 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {channels.map((channel) => {
                const Icon = channel.icon;
                const selected = selectedChannels.includes(channel.name);
                return (
                  <Button
                    key={channel.name}
                    type="button"
                    variant="outline"
                    disabled={!channel.available}
                    aria-pressed={selected}
                    onClick={() => toggleChannel(channel.name)}
                    className={cn(
                      "h-9 justify-start gap-2 rounded-md border-ink-200 bg-white px-2.5 text-[12px] font-normal text-ink-700 shadow-none hover:border-ink-300 hover:bg-white",
                      selected && "border-ink-900 text-ink-900",
                      !channel.available && "opacity-55"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{channel.name}</span>
                    {!channel.available && (
                      <span className="ml-auto text-[9px] uppercase tracking-wide text-ink-400">
                        Soon
                      </span>
                    )}
                  </Button>
                );
              })}
            </div>

            <p className="mt-4 flex items-center gap-1.5 text-[12px] text-ink-400">
              <Info className="h-3.5 w-3.5" />
              Chat bubble and Agent page go live now. The rest are rolling out soon.
            </p>
          </section>
        )}

      </div>

      <AddSourceSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        tab={sheetTab}
        onTabChange={setSheetTab}
        agentID={agentID}
        textName={textName}
        onTextName={setTextName}
        textBody={textBody}
        onTextBody={setTextBody}
        question={question}
        onQuestion={setQuestion}
        answer={answer}
        onAnswer={setAnswer}
        busy={adding}
        error={error}
        onAddText={() => void addText()}
        onAddQA={() => void addQAPair()}
      />

      <Panel open={testOpen} onOpenChange={setTestOpen}>
        <PanelContent className="sm:max-w-[480px]">
          <PanelHeader>
            <PanelTitle>Test {agentName}</PanelTitle>
            <PanelDescription>
              Answers use the current draft instructions and your saved knowledge. Nothing is
              sent to customers.
            </PanelDescription>
          </PanelHeader>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-ink-200">
            <AgentTestChat
              agentName={agentName}
              onAsk={askAgent}
              className="min-h-[420px] flex-1"
            />
          </div>
        </PanelContent>
      </Panel>
    </Shell>
  );
}

function Shell({
  step,
  showSteps,
  widget,
  onSkip,
  onTest,
  footer,
  children,
}: {
  step: number;
  showSteps: boolean;
  widget?: string;
  onSkip?: () => void;
  onTest?: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-screen bg-white">
      <section className="relative flex min-h-screen flex-1 flex-col items-center bg-white px-5 pb-6 pt-10 sm:px-8 lg:h-screen lg:min-h-0 lg:px-0 lg:pt-12">
        <div className="flex w-full max-w-[452px] flex-1 flex-col lg:min-h-0">
          <header className="flex h-8 shrink-0 items-center justify-between">
            <Link href="/" aria-label="Axiom home">
              <LogoMark />
            </Link>
            <div className="flex items-center gap-3">
              {showSteps && (
                <div
                  className="flex items-center gap-1.5"
                  role="img"
                  aria-label={`Step ${step + 1} of ${steps.length}`}
                >
                  {steps.map((label, index) => (
                    <span
                      key={label}
                      className={cn(
                        "block h-2 w-2 rotate-45",
                        index <= step ? "bg-ink-900" : "bg-ink-200"
                      )}
                    />
                  ))}
                </div>
              )}
              {onTest && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onTest}
                  className="h-7 px-2 text-[11px] font-normal text-ink-500 hover:bg-ink-50 hover:text-ink-800"
                >
                  Test agent
                </Button>
              )}
              {onSkip && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onSkip}
                  className="h-7 px-2 text-[11px] font-normal text-ink-400 hover:bg-ink-50 hover:text-ink-700"
                >
                  Skip
                </Button>
              )}
            </div>
          </header>
          <div className="flex-1 pt-0 lg:min-h-0 lg:overflow-y-auto">{children}</div>
          {footer && <div className="shrink-0 pt-4">{footer}</div>}
        </div>
      </section>

      <BrandPanel step={step} widget={widget} />
    </main>
  );
}

function BrandPanel({ step, widget }: { step: number; widget?: string }) {
  const testimonial = testimonials[Math.min(step, testimonials.length - 1)];
  return (
    <aside className="sticky top-0 hidden h-screen w-1/2 shrink-0 overflow-hidden bg-brand lg:flex lg:flex-col">
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, rgba(255,255,255,0.10) 0 1px, transparent 1px 104px), repeating-linear-gradient(-45deg, rgba(255,255,255,0.10) 0 1px, transparent 1px 104px)",
        }}
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(closest-side_at_50%_35%,rgba(255,255,255,0.10),transparent_70%)]" />

      <div className="relative flex flex-1 items-center justify-center px-10">
        {widget ? (
          <WidgetPreview agentName={widget} />
        ) : (
          <Card className="w-full max-w-[367px] rounded-lg border-white/20 bg-white p-8 shadow-[0_3px_7px_rgba(0,0,0,0.10),0_28px_48px_-12px_rgba(0,0,0,0.35)]">
            <p className="text-[20px] font-semibold tracking-[-0.03em] text-ink-800">
              {testimonial.company}
            </p>
            <blockquote className="mt-5 text-[13.5px] font-medium leading-[1.6] text-ink-800">
              &ldquo;{testimonial.quote}&rdquo;
            </blockquote>
            <p className="mt-5 text-[12px] text-ink-500">
              <span className="font-medium text-ink-800">{testimonial.name}</span>
              {", "}
              {testimonial.role}
            </p>
          </Card>
        )}
      </div>

      <div className="relative px-10 pb-10">
        <div className="grid grid-cols-5 overflow-hidden rounded-sm border-l border-t border-white/15">
          {logos.map((logo) => (
            <div
              key={logo}
              className="grid h-[46px] place-items-center border-b border-r border-white/15 px-1"
            >
              <span className="truncate text-[12px] font-semibold tracking-[-0.01em] text-white/85">
                {logo}
              </span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}

function WidgetPreview({ agentName }: { agentName: string }) {
  return (
    <div className="w-full max-w-[360px]">
      <div className="overflow-hidden rounded-2xl border border-white/25 bg-white shadow-[0_28px_60px_-18px_rgba(0,0,0,0.45)]">
        <div className="flex items-center gap-2.5 bg-ink-900 px-3 py-2.5 text-white">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-white/15">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11.5px] font-medium">{agentName}</p>
            <p className="text-[9px] text-white/50">AI agent</p>
          </div>
          <span className="text-[11px] text-white/40">···</span>
          <span className="text-[12px] text-white/60">×</span>
        </div>
        <div className="min-h-[320px] space-y-2.5 bg-[#F1F2F6] p-3.5">
          <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-white px-3 py-2 text-[11px] leading-relaxed text-ink-700 shadow-sm">
            My headphones arrived damaged. Can I return them?
          </div>
          <div className="max-w-[90%] rounded-2xl rounded-bl-md bg-ink-900 px-3 py-2 text-[11px] leading-relaxed text-white shadow-sm">
            Sorry about that. Damaged items are always eligible for a replacement. Want me to
            start one?
          </div>
        </div>
        <div className="border-t border-ink-100 bg-white p-2.5">
          <div className="flex items-center gap-2 rounded-full border border-ink-200 px-3 py-2 text-[10.5px] text-ink-300">
            Ask a question…
            <span className="ml-auto flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full border border-ink-300" />
              <span className="h-3 w-3 rounded-full border border-ink-300" />
            </span>
          </div>
        </div>
      </div>
      <div className="mt-3 flex justify-end">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-3 py-2 text-[10.5px] font-medium text-white shadow-lift">
          <MessageCircle className="h-3 w-3" /> Ask anything
        </span>
      </div>
    </div>
  );
}


function ChoiceChip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "h-8 rounded-md border-ink-200 bg-white px-3 text-[12.5px] font-normal text-ink-700 shadow-none hover:border-ink-300 hover:bg-white",
        selected && "border-ink-900 font-medium text-ink-900"
      )}
    >
      {children}
    </Button>
  );
}

function SourceIcon({ kind }: { kind: Source["kind"] }) {
  if (kind === "website") return <Globe className="h-3.5 w-3.5" />;
  if (kind === "qa") return <HelpCircle className="h-3.5 w-3.5" />;
  if (kind === "file") return <Upload className="h-3.5 w-3.5" />;
  return <FileText className="h-3.5 w-3.5" />;
}

function ToolChip({
  tool,
  selected,
  onClick,
}: {
  tool: { name: string; icon: LucideIcon };
  selected: boolean;
  onClick: () => void;
}) {
  const Icon = tool.icon;
  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "h-8 gap-1.5 rounded-md border-ink-200 bg-white px-2.5 text-[12.5px] font-normal text-ink-700 shadow-none hover:border-ink-300 hover:bg-white",
        selected && "border-ink-900 font-medium text-ink-900"
      )}
    >
      <Icon className="h-3.5 w-3.5 text-ink-500" />
      {tool.name}
    </Button>
  );
}

function AgentTestChat({
  agentName,
  onAsk,
  className,
}: {
  agentName: string;
  onAsk: (
    question: string,
    conversationID?: string
  ) => Promise<{ reply: string; sources: { name: string }[]; conversation_id: string }>;
  className?: string;
}) {
  type TestMessage = { role: "user" | "assistant"; text: string; sources?: number };

  const [messages, setMessages] = useState<TestMessage[]>([
    {
      role: "assistant",
      text: `Hi! I'm ${agentName}. Ask me something your customers might ask, and I'll answer from your knowledge.`,
    },
  ]);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [chatError, setChatError] = useState("");
  const [conversationID, setConversationID] = useState<string>();
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, asking]);

  async function send(text: string) {
    const value = text.trim();
    if (!value || asking) return;
    setQuestion("");
    setChatError("");
    setMessages((current) => [...current, { role: "user", text: value }]);
    setAsking(true);
    try {
      const result = await onAsk(value, conversationID);
      setConversationID(result.conversation_id);
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          text: result.reply,
          sources: result.sources?.length ?? 0,
        },
      ]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : "Could not reach the agent");
    } finally {
      setAsking(false);
    }
  }

  return (
    <div className={cn("flex min-h-0 flex-col bg-[#F4F5F8]", className)}>
      <div
        ref={listRef}
        aria-live="polite"
        className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4"
      >
        {messages.map((message, index) => (
          <div key={index} className="space-y-1">
            <div
              className={cn(
                "rounded-2xl px-3 py-2 text-[11.5px] leading-relaxed shadow-sm",
                message.role === "user"
                  ? "ml-auto max-w-[86%] whitespace-pre-line rounded-br-md bg-ink-900 text-white"
                  : "max-w-[92%] whitespace-pre-line rounded-bl-md bg-white text-ink-700"
              )}
            >
              {message.text}
            </div>
            {message.role === "assistant" && message.sources !== undefined && (
              <div className="flex items-center gap-1 text-[9px] text-ink-400">
                <CheckCircle2 className="h-2.5 w-2.5 text-emerald-500" />
                {message.sources} source{message.sources === 1 ? "" : "s"}
              </div>
            )}
          </div>
        ))}
        {asking && (
          <div className="flex w-fit items-center gap-1.5 rounded-2xl rounded-bl-md bg-white px-3 py-2 text-[10.5px] text-ink-400 shadow-sm">
            <Loader2 className="h-3 w-3 animate-spin" /> Thinking…
          </div>
        )}
        {messages.length === 1 && !asking && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {["What can you help me with?", "How do I get started?"].map((suggestion) => (
              <Button
                key={suggestion}
                type="button"
                variant="outline"
                size="sm"
                disabled={asking}
                onClick={() => void send(suggestion)}
                className="h-7 rounded-full border-ink-200 bg-white px-2.5 text-[10.5px] font-normal text-ink-500"
              >
                {suggestion}
              </Button>
            ))}
          </div>
        )}
      </div>
      {chatError && (
        <p className="px-4 pb-2 text-[10.5px] leading-relaxed text-red-600">{chatError}</p>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send(question);
        }}
        className="flex items-center gap-2 border-t border-ink-100 bg-white p-2.5"
      >
        <Input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask a question…"
          disabled={asking}
          className="h-9 flex-1 rounded-full border-ink-200 text-[11px] shadow-none focus-visible:ring-1"
        />
        <Button
          type="submit"
          size="icon"
          aria-label="Ask agent"
          disabled={asking || !question.trim()}
          className="h-9 w-9 shrink-0 rounded-full bg-ink-900 text-white hover:bg-ink-800"
        >
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </form>
    </div>
  );
}

function AddSourceSheet({
  open,
  onOpenChange,
  tab,
  onTabChange,
  agentID,
  textName,
  onTextName,
  textBody,
  onTextBody,
  question,
  onQuestion,
  answer,
  onAnswer,
  busy,
  error,
  onAddText,
  onAddQA,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tab: string;
  onTabChange: (value: string) => void;
  agentID: string;
  textName: string;
  onTextName: (value: string) => void;
  textBody: string;
  onTextBody: (value: string) => void;
  question: string;
  onQuestion: (value: string) => void;
  answer: string;
  onAnswer: (value: string) => void;
  busy: boolean;
  error: string;
  onAddText: () => void;
  onAddQA: () => void;
}) {
  return (
    <Panel open={open} onOpenChange={onOpenChange}>
      <PanelContent>
        <PanelHeader>
          <PanelTitle>Add knowledge</PanelTitle>
          <PanelDescription>
            Paste text, add a Q&amp;A pair, or upload files from the dashboard.
          </PanelDescription>
        </PanelHeader>

        <Tabs value={tab} onValueChange={onTabChange} className="mt-2">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="text" className="gap-1.5 text-[12px]">
              <FileText className="h-3.5 w-3.5" /> Text
            </TabsTrigger>
            <TabsTrigger value="qa" className="gap-1.5 text-[12px]">
              <HelpCircle className="h-3.5 w-3.5" /> Q&amp;A
            </TabsTrigger>
            <TabsTrigger value="files" className="gap-1.5 text-[12px]">
              <BookOpen className="h-3.5 w-3.5" /> Files
            </TabsTrigger>
          </TabsList>

          <TabsContent value="text" className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="text-name">Name</Label>
              <Input
                id="text-name"
                value={textName}
                onChange={(event) => onTextName(event.target.value)}
                placeholder="Return policy"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="text-body">Content</Label>
              <Textarea
                id="text-body"
                value={textBody}
                onChange={(event) => onTextBody(event.target.value)}
                rows={8}
                placeholder="Paste the policy, article, or notes your agent should learn."
              />
            </div>
            <Button
              type="button"
              onClick={onAddText}
              disabled={busy}
              className="h-9 w-full bg-ink-900 text-[12px] text-white hover:bg-ink-800"
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Add text
            </Button>
          </TabsContent>

          <TabsContent value="qa" className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="qa-question">Question</Label>
              <Input
                id="qa-question"
                value={question}
                onChange={(event) => onQuestion(event.target.value)}
                placeholder="What is your return window?"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qa-answer">Answer</Label>
              <Textarea
                id="qa-answer"
                value={answer}
                onChange={(event) => onAnswer(event.target.value)}
                rows={6}
                placeholder="Items can be returned within 30 days of delivery."
              />
            </div>
            <Button
              type="button"
              onClick={onAddQA}
              disabled={busy}
              className="h-9 w-full bg-ink-900 text-[12px] text-white hover:bg-ink-800"
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Add Q&amp;A
            </Button>
          </TabsContent>

          <TabsContent value="files" className="mt-4">
            <div className="rounded-lg border border-dashed border-ink-200 px-4 py-8 text-center">
              <Upload className="mx-auto h-5 w-5 text-ink-300" />
              <p className="mt-2 text-[12.5px] font-medium text-ink-700">
                PDF, DOCX, TXT and past tickets
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-ink-400">
                File uploads live in the dashboard, where you can review extracted text before
                indexing.
              </p>
              <Button asChild variant="outline" className="mt-4 h-8 text-[11.5px]">
                <Link href={agentID ? `/dashboard/${agentID}/sources` : "/dashboard"}>
                  Open knowledge sources <ArrowRight className="h-3 w-3" />
                </Link>
              </Button>
            </div>
          </TabsContent>
        </Tabs>

        {error && (
          <Alert variant="destructive" className="border-red-200 bg-red-50 py-2">
            <AlertDescription className="text-[11.5px]">{error}</AlertDescription>
          </Alert>
        )}

        <PanelFooter className="mt-auto pt-4">
          <p className="text-[10.5px] leading-relaxed text-ink-400">
            Knowledge is indexed with embeddings. The agent cites the source it used in every
            answer.
          </p>
        </PanelFooter>
      </PanelContent>
    </Panel>
  );
}

function Footer() {
  return (
    <div className="mt-6 flex shrink-0 items-center justify-between text-[11px] text-ink-400">
      <span>© 2026 Axiom Inc.</span>
      <div className="flex items-center gap-4">
        <span>Terms</span>
        <span>Privacy</span>
      </div>
    </div>
  );
}

function LaunchView({
  agentName,
  instructions,
  sources,
  channels: selected,
  launching,
  error,
  onBack,
  onLaunch,
  onAsk,
}: {
  agentName: string;
  instructions: string;
  sources: Source[];
  channels: string[];
  launching: boolean;
  error: string;
  onBack: () => void;
  onLaunch: () => void;
  onAsk: (
    question: string,
    conversationID?: string
  ) => Promise<{ reply: string; sources: { name: string }[]; conversation_id: string }>;
}) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#F4F4F2]">
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, rgba(11,11,14,0.055) 0 1px, transparent 1px 104px), repeating-linear-gradient(-45deg, rgba(11,11,14,0.055) 0 1px, transparent 1px 104px)",
        }}
      />

      <div className="relative flex min-h-screen flex-col items-center justify-center px-5 py-16">
        <div className="grid w-full max-w-[960px] items-center gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
          <div className="hidden space-y-3 lg:block">
            <Card className="rounded-xl border-ink-200/80 bg-white/90 p-4 shadow-soft backdrop-blur">
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink-400">
                Model &amp; instructions
              </p>
              <div className="mt-2 flex items-center gap-2 rounded-md border border-ink-200 bg-white px-2.5 py-2 text-[11px] text-ink-600">
                <Sparkles className="h-3.5 w-3.5 text-brand" /> Axiom Support · standard
              </div>
              <p className="mt-2 line-clamp-4 whitespace-pre-line text-[10.5px] leading-relaxed text-ink-400">
                {instructions}
              </p>
            </Card>
            <Card className="rounded-xl border-ink-200/80 bg-white/90 p-4 shadow-soft backdrop-blur">
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink-400">
                Sources
              </p>
              <p className="mt-1 text-[20px] font-semibold tracking-[-0.03em] text-ink-900">
                {sources.length}
              </p>
              <p className="text-[11px] text-ink-400">
                {sources.length === 1 ? "source indexed" : "sources indexed"}
              </p>
              <div className="mt-2 space-y-1">
                {sources.slice(0, 3).map((source) => (
                  <p key={source.id} className="truncate text-[10.5px] text-ink-500">
                    {source.name}
                  </p>
                ))}
              </div>
            </Card>
            <Card className="rounded-xl border-ink-200/80 bg-white/90 p-4 shadow-soft backdrop-blur">
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink-400">
                Channels
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                {selected.map((channel) => (
                  <Badge key={channel} variant="secondary" className="text-[10px] font-normal">
                    {channel}
                  </Badge>
                ))}
              </div>
            </Card>
          </div>

          <div className="mx-auto w-full max-w-[380px]">
            <div className="overflow-hidden rounded-[22px] border border-ink-200 bg-white shadow-[0_24px_64px_-24px_rgba(11,11,14,0.35)]">
              <div className="flex items-center gap-2.5 bg-ink-900 px-4 py-3 text-white">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-white/15">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11.5px] font-medium">{agentName}</p>
                  <p className="text-[9px] text-white/50">AI agent · test before publishing</p>
                </div>
                <span className="text-[10px] text-white/40">···</span>
              </div>
              <AgentTestChat agentName={agentName} onAsk={onAsk} className="h-[360px]" />
            </div>
            <p className="mt-3 text-center text-[10.5px] text-ink-400">
              Ask a question to test the agent before you publish.
            </p>
          </div>
        </div>

        {error && (
          <Alert variant="destructive" className="mt-6 w-full max-w-[520px] border-red-200 bg-red-50">
            <AlertDescription className="text-[12px]">{error}</AlertDescription>
          </Alert>
        )}

        <div className="mt-8 flex w-full max-w-[960px] items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            onClick={onBack}
            className="h-9 gap-1.5 text-[12px] text-ink-500"
            disabled={launching}
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </Button>
          <Button
            type="button"
            onClick={onLaunch}
            disabled={launching}
            className="h-10 gap-1.5 rounded-full border border-ink-200 bg-white px-4 text-[12px] font-medium text-ink-800 shadow-sm hover:bg-white"
          >
            {launching ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Publishing…
              </>
            ) : (
              <>
                Continue <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </Button>
        </div>
      </div>
    </main>
  );
}

function SuccessView({
  agentName,
  agentID,
  chatKey,
  sources,
  channels: selected,
  onDashboard,
}: {
  agentName: string;
  agentID: string;
  chatKey: string;
  sources: number;
  channels: string[];
  onDashboard: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col pt-10">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
        <CheckCircle2 className="h-6 w-6" />
      </span>
      <h1 className="mt-5 text-[28px] font-semibold leading-[1.3] tracking-[-0.02em] text-ink-900">
        {agentName} is live.
      </h1>
      <p className="mt-2 text-[13px] leading-relaxed text-ink-500">
        Published to {selected.length} channel{selected.length === 1 ? "" : "s"} with {sources}{" "}
        knowledge source{sources === 1 ? "" : "s"}. You can change any of this later.
      </p>

      <Card className="mt-6 p-4 shadow-soft">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink-900 text-[12px] font-semibold text-white">
              {agentName.charAt(0)}
            </span>
            <div>
              <p className="text-[12px] font-medium text-ink-800">{agentName}</p>
              <p className="flex items-center gap-1 text-[10px] text-emerald-600">
                <span className="h-1 w-1 rounded-full bg-emerald-500" /> Live · just now
              </p>
            </div>
          </div>
          <Badge
            variant="outline"
            className="border-emerald-200 bg-emerald-50 text-[10px] font-medium text-emerald-700"
          >
            Active
          </Badge>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {selected.map((channel) => (
            <Badge key={channel} variant="outline" className="text-[10px] font-normal text-ink-500">
              {channel}
            </Badge>
          ))}
        </div>
      </Card>

      <div className="mt-3 space-y-1.5 rounded-lg border border-ink-200/80 bg-[#FCFCFA] p-3">
        {[
          ["Instructions", "Saved as version 1"],
          ["Knowledge", `${sources} source${sources === 1 ? "" : "s"} indexed`],
          ["Channels", selected.join(", ") || "None"],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between text-[11px]">
            <span className="text-ink-400">{label}</span>
            <span className="font-medium text-ink-700">{value}</span>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          onClick={onDashboard}
          className="h-10 flex-1 rounded-lg bg-ink-900 text-[12px] font-medium text-white hover:bg-ink-800"
        >
          Go to dashboard <ArrowRight className="h-3.5 w-3.5" />
        </Button>
        {chatKey && (
          <Button
            asChild
            variant="outline"
            className="h-10 flex-1 rounded-lg border-ink-200 bg-white text-[12px] font-medium text-ink-700 hover:bg-white"
          >
            <Link href={`/chat/${chatKey}`} target="_blank">
              Open agent page
            </Link>
          </Button>
        )}
      </div>

      {agentID && (
        <Button
          asChild
          variant="ghost"
          className="mt-2 h-9 text-[11.5px] font-normal text-ink-500"
        >
          <Link href={`/dashboard/${agentID}/playground`}>Open playground</Link>
        </Button>
      )}

      <Footer />
    </div>
  );
}
