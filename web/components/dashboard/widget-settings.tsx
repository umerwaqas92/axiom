"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, ExternalLink, MessageCircle, Plus, RotateCcw, Send, Trash2 } from "lucide-react";

import { Card } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

type WidgetConfig = {
  title: string;
  welcome_message: string;
  accent_color: string;
  suggestions: string[];
  lead_capture: boolean;
  placeholder: string;
  footer: string;
  show_branding: boolean;
  avatar: string;
  theme: "light" | "dark";
  bubble_position: "left" | "right";
  auto_open: number;
  allowed_domains: string;
  agent_name?: string;
};

const sizeBudget = 1024 * 1024;

function Preview({ config }: { config: WidgetConfig }) {
  const accent = config.accent_color || "#2F5BFF";
  return (
    <div className="relative flex min-h-[560px] items-center justify-center overflow-hidden rounded-2xl border border-ink-200 bg-white">
      <div
        className="absolute inset-0 opacity-70"
        style={{
          backgroundImage: "radial-gradient(circle at 1px 1px, #e2e2dc 1px, transparent 0)",
          backgroundSize: "16px 16px",
        }}
      />
      <div
        className={cn(
          "relative flex w-[300px] flex-col overflow-hidden rounded-2xl border shadow-xl",
          config.theme === "dark" ? "border-ink-800 bg-[#0F1115]" : "border-ink-200 bg-white"
        )}
      >
        <header
          className="flex items-center gap-1.5 px-3 py-2.5 text-white"
          style={{ backgroundColor: accent }}
        >
          {config.avatar && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={config.avatar} alt="" className="h-4 w-4 rounded object-cover" />
          )}
          <span className="min-w-0 flex-1 truncate text-[11.5px] font-medium">
            {config.title || config.agent_name || "Chat"}
          </span>
          <RotateCcw className="h-3 w-3 opacity-80" />
        </header>
        <div
          className={cn(
            "min-h-[240px] space-y-2.5 p-3",
            config.theme === "dark" && "bg-[#12141A]"
          )}
        >
          <div
            className={cn(
              "max-w-[90%] rounded-2xl rounded-bl-sm px-3 py-2 text-[10.5px] leading-relaxed",
              config.theme === "dark"
                ? "bg-[#1C1F26] text-white/85"
                : "bg-ink-100 text-ink-700"
            )}
          >
            {config.welcome_message || "Hi! What can I help you with?"}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {config.suggestions.slice(0, 6).map((suggestion) => (
              <span
                key={suggestion}
                className={cn(
                "rounded-full border px-2 py-1 text-[9px]",
                config.theme === "dark"
                  ? "border-white/15 text-white/60"
                  : "border-ink-200 text-ink-500"
              )}
              >
                {suggestion}
              </span>
            ))}
          </div>
        </div>
        <div
          className={cn(
            "flex items-center gap-1.5 border-t border-ink-100 p-2.5",
            config.theme === "dark" && "border-white/10 bg-[#0F1115]"
          )}
        >
          <span
            className={cn(
              "flex-1 rounded-full border px-2.5 py-1.5 text-[9.5px]",
              config.theme === "dark"
                ? "border-white/10 text-white/40"
                : "border-ink-200 text-ink-400"
            )}
          >
            {config.placeholder || "Message..."}
          </span>
          <span
            className="grid h-6 w-6 place-items-center rounded-full text-white"
            style={{ backgroundColor: accent }}
          >
            <Send className="h-2.5 w-2.5" />
          </span>
        </div>
        {config.footer && (
          <p className="px-3 pb-1 text-center text-[8px] text-ink-400">{config.footer}</p>
        )}
        {config.show_branding && (
          <p className="pb-2 text-center text-[8px] text-ink-400">Powered by Axiom</p>
        )}
      </div>
      <span
        className={cn(
          "absolute bottom-12 grid h-11 w-11 place-items-center rounded-full text-white shadow-lg",
          config.bubble_position === "left" ? "left-12" : "right-12"
        )}
        style={{ backgroundColor: accent }}
      >
        <MessageCircle className="h-5 w-5" />
      </span>
      {config.auto_open > 0 && (
        <span className="absolute bottom-2 right-0 text-[8.5px] text-ink-400">
          Opens automatically after {config.auto_open}s
        </span>
      )}
    </div>
  );
}

export function WidgetSettings({ agent }: { agent: string }) {
  const { workspace } = useAuth();
  const base = workspace ? `/v1/workspaces/${workspace.id}/agents/${agent}` : "";
  const [config, setConfig] = useState<WidgetConfig>();
  const [saved, setSaved] = useState<WidgetConfig>();
  const [stats, setStats] = useState<{ count: number; bytes: number }>();
  const [instructions, setInstructions] = useState("");
  const [chatKey, setChatKey] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!base) return;
    let active = true;
    Promise.all([
      api<WidgetConfig>(`${base}/widget`),
      api<{ sources: { bytes: number }[] }>(`${base}/sources`),
      api<{ instructions: string }>(`${base}/instructions`),
      api<{ key: string }>(`${base}/channels/chat-link`).catch(() => ({ key: "" })),
    ])
      .then(([widget, sources, config, link]) => {
        if (!active) return;
        setConfig(widget);
        setSaved(widget);
        setStats({
          count: sources.sources.length,
          bytes: sources.sources.reduce((sum, row) => sum + row.bytes, 0),
        });
        setInstructions(config.instructions);
        setChatKey(link.key);
      })
      .catch((err) => active && setError(err instanceof Error ? err.message : "Could not load widget"));
    return () => {
      active = false;
    };
  }, [base]);

  function update(patch: Partial<WidgetConfig>) {
    setConfig((current) => (current ? { ...current, ...patch } : current));
  }

  async function save() {
    if (!config || !base) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await api<WidgetConfig>(`${base}/widget`, {
        method: "PUT",
        body: JSON.stringify({
          title: config.title,
          welcome_message: config.welcome_message,
          accent_color: config.accent_color,
          suggestions: config.suggestions.filter((item) => item.trim()),
          lead_capture: config.lead_capture,
          placeholder: config.placeholder,
          footer: config.footer,
          show_branding: config.show_branding,
          avatar: config.avatar,
          theme: config.theme,
          bubble_position: config.bubble_position,
          auto_open: config.auto_open,
          allowed_domains: config.allowed_domains,
        }),
      });
      setConfig(result);
      setSaved(result);
      setNotice("Chat widget saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save widget");
    } finally {
      setBusy(false);
    }
  }

  const dirty = !!config && JSON.stringify(config) !== JSON.stringify(saved);

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(`${label} copied.`);
    } catch {
      setError("Could not copy to the clipboard.");
    }
  }

  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const href = chatKey ? `${origin}/chat/${chatKey}` : "";
  const embed = href
    ? `<iframe src="${href}" title="${config?.title || "Chat"}" width="420" height="560" style="max-width:100%;border:0" loading="lazy"></iframe>`
    : "";
  const bubble = href
    ? `<script async src="${origin}/chat-bubble.js" data-chat="${href}"></script>`
    : "";

  if (error && !config) {
    return (
      <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
        {error}
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-[1180px] space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.03em] text-ink-900">Chat widget</h1>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-500">
            Customize the bubble, appearance, and greetings customers see.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/chat/${chatKey}`} target="_blank">
              Preview <ExternalLink className="ml-1 h-3 w-3" />
            </Link>
          </Button>
          <Button
            size="sm"
            onClick={() => void save()}
            disabled={busy || !dirty}
            className="bg-ink-900 text-white hover:bg-ink-800"
          >
            {busy ? "Saving…" : dirty ? "Save changes" : "Saved"}
          </Button>
        </div>
      </div>

      {(error || notice) && (
        <p
          role={error ? "alert" : "status"}
          className={cn(
            "rounded-lg px-3 py-2 text-[12px]",
            error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
          )}
        >
          {error || notice}
        </p>
      )}

      {!config && (
        <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
          <Skeleton className="h-[520px] w-full" />
          <Skeleton className="h-[520px] w-full" />
        </div>
      )}

      {config && (
        <div className="grid items-start gap-4 lg:grid-cols-[380px_1fr]">
          <Card className="p-3">
            <Tabs defaultValue="overview">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="overview" className="text-[11px]">
                  Overview
                </TabsTrigger>
                <TabsTrigger value="display" className="text-[11px]">
                  Display
                </TabsTrigger>
                <TabsTrigger value="deploy" className="text-[11px]">
                  Deploy
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-4 pt-3">
                <section className="space-y-2">
                  <p className="text-[11px] font-medium text-ink-700">Model</p>
                  <div className="rounded-lg border border-ink-200 px-3 py-2 text-[11.5px]">
                    Auto
                    <span className="ml-2 text-[10px] text-ink-400">balanced quality and cost</span>
                  </div>
                </section>

                <section className="space-y-2">
                  <p className="text-[11px] font-medium text-ink-700">Data sources</p>
                  <div className="rounded-lg border border-ink-200 px-3 py-2.5">
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="text-emerald-600">● Synced</span>
                      <span className="text-ink-500">
                        {((stats?.bytes ?? 0) / 1024).toFixed(0)} KB
                      </span>
                    </div>
                    <Progress
                      value={Math.min(100, ((stats?.bytes ?? 0) / sizeBudget) * 100)}
                      className="mt-2 h-1.5"
                    />
                    <p className="mt-1.5 text-[9.5px] text-ink-400">
                      Using {((stats?.bytes ?? 0) / 1024).toFixed(0)} KB of 1 MB · {stats?.count ?? 0}{" "}
                      sources
                    </p>
                  </div>
                  <Button asChild variant="outline" size="sm" className="h-7 w-full text-[10.5px]">
                    <Link href={`/dashboard/${agent}/sources`}>
                      Manage sources <ArrowUpRight className="ml-1 h-3 w-3" />
                    </Link>
                  </Button>
                </section>

                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-medium text-ink-700">Instructions</p>
                    <Button asChild variant="ghost" size="sm" className="h-6 text-[10px]">
                      <Link href={`/dashboard/${agent}/instructions`}>
                        Edit <ArrowUpRight className="ml-0.5 h-3 w-3" />
                      </Link>
                    </Button>
                  </div>
                  <div className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg border border-ink-200 bg-[#FCFCFA] p-2.5 text-[10.5px] leading-relaxed text-ink-600">
                    {instructions || "No instructions saved yet."}
                  </div>
                </section>

                <section className="space-y-1.5 border-t border-ink-100 pt-3">
                  <p className="text-[11px] font-medium text-ink-700">Visibility</p>
                  <p className="text-[10px] leading-relaxed text-ink-400">
                    {chatKey
                      ? "This widget is live on your public chat link and embeds."
                      : "Enable the public chat link in Channels to deploy this widget."}
                  </p>
                </section>
              </TabsContent>

              <TabsContent value="display" className="space-y-4 pt-3">
                <div className="space-y-1.5">
                  <Label htmlFor="widget-title" className="text-[11px]">
                    Widget title
                  </Label>
                  <Input
                    id="widget-title"
                    maxLength={120}
                    value={config.title}
                    onChange={(event) => update({ title: event.target.value })}
                    className="h-8 text-[11.5px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="widget-welcome" className="text-[11px]">
                    Welcome message
                  </Label>
                  <Textarea
                    id="widget-welcome"
                    rows={3}
                    maxLength={600}
                    value={config.welcome_message}
                    onChange={(event) => update({ welcome_message: event.target.value })}
                    className="text-[11.5px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="widget-avatar" className="text-[11px]">
                    Agent avatar
                  </Label>
                  <div className="flex items-center gap-2">
                    {config.avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={config.avatar} alt="" className="h-9 w-9 rounded-lg border border-ink-200 object-cover" />
                    ) : (
                      <span className="grid h-9 w-9 place-items-center rounded-lg border border-dashed border-ink-300 text-[9px] text-ink-400">
                        None
                      </span>
                    )}
                    <Input
                      id="widget-avatar"
                      type="file"
                      accept="image/png,image/jpeg,image/svg+xml"
                      className="h-8 flex-1 text-[10.5px]"
                      onChange={async (event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (!file) return;
                        if (file.size > 200 * 1024) {
                          setError("Avatars must be 200 KB or smaller.");
                          return;
                        }
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === "string") {
                            update({ avatar: reader.result });
                            setNotice("");
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                    {config.avatar && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => update({ avatar: "" })}
                        className="h-8 text-[10px] text-ink-400"
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="widget-theme" className="text-[11px]">
                      Theme
                    </Label>
                    <Select
                      value={config.theme}
                      onValueChange={(value) => update({ theme: value as "light" | "dark" })}
                    >
                      <SelectTrigger id="widget-theme" aria-label="Widget theme" className="h-8 text-[11.5px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="light">Light</SelectItem>
                        <SelectItem value="dark">Dark</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="widget-position" className="text-[11px]">
                      Launcher position
                    </Label>
                    <Select
                      value={config.bubble_position}
                      onValueChange={(value) =>
                        update({ bubble_position: value as "left" | "right" })
                      }
                    >
                      <SelectTrigger
                        id="widget-position"
                        aria-label="Launcher position"
                        className="h-8 text-[11.5px]"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="right">Bottom right</SelectItem>
                        <SelectItem value="left">Bottom left</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="widget-auto-open" className="text-[11px]">
                    Auto-open delay (seconds)
                  </Label>
                  <Input
                    id="widget-auto-open"
                    type="number"
                    min={0}
                    max={300}
                    value={config.auto_open}
                    onChange={(event) =>
                      update({ auto_open: Math.max(0, Number(event.target.value) || 0) })
                    }
                    className="h-8 w-24 text-[11.5px]"
                  />
                  <p className="text-[10px] text-ink-400">0 keeps the widget closed until clicked.</p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="widget-placeholder" className="text-[11px]">
                    Message placeholder
                  </Label>
                  <Input
                    id="widget-placeholder"
                    maxLength={80}
                    value={config.placeholder}
                    onChange={(event) => update({ placeholder: event.target.value })}
                    className="h-8 text-[11.5px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="widget-footer" className="text-[11px]">
                    Footer note
                  </Label>
                  <Input
                    id="widget-footer"
                    maxLength={200}
                    placeholder="Optional, shown under the message box"
                    value={config.footer}
                    onChange={(event) => update({ footer: event.target.value })}
                    className="h-8 text-[11.5px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="widget-color" className="text-[11px]">
                    Accent color
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="widget-color"
                      type="color"
                      value={config.accent_color}
                      onChange={(event) => update({ accent_color: event.target.value })}
                      className="h-8 w-12 cursor-pointer p-1"
                    />
                    <Input
                      aria-label="Accent color hex"
                      maxLength={7}
                      value={config.accent_color}
                      onChange={(event) => update({ accent_color: event.target.value })}
                      className="h-8 flex-1 text-[11.5px]"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-medium text-ink-700">Suggested questions</p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={config.suggestions.length >= 6}
                      onClick={() => update({ suggestions: [...config.suggestions, ""] })}
                      className="h-6 gap-1 text-[10px]"
                    >
                      <Plus className="h-3 w-3" /> Add
                    </Button>
                  </div>
                  <div className="space-y-1.5">
                    {config.suggestions.map((suggestion, index) => (
                      <div key={index} className="flex items-center gap-1.5">
                        <Input
                          aria-label={`Suggested question ${index + 1}`}
                          maxLength={120}
                          value={suggestion}
                          onChange={(event) =>
                            update({
                              suggestions: config.suggestions.map((item, itemIndex) =>
                                itemIndex === index ? event.target.value : item
                              ),
                            })
                          }
                          className="h-8 text-[11px]"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Remove question"
                          onClick={() =>
                            update({
                              suggestions: config.suggestions.filter(
                                (_, itemIndex) => itemIndex !== index
                              ),
                            })
                          }
                          className="h-7 w-7 text-ink-400"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-start justify-between gap-3 border-t border-ink-100 pt-3">
                  <div>
                    <p className="text-[11px] font-medium text-ink-700">Show &quot;Powered by Axiom&quot;</p>
                    <p className="text-[10px] leading-relaxed text-ink-400">
                      Turn off to hide the branding under the message box.
                    </p>
                  </div>
                  <Switch
                    aria-label="Show Axiom branding"
                    checked={config.show_branding}
                    onCheckedChange={(value) => update({ show_branding: value })}
                  />
                </div>

                <div className="flex items-start justify-between gap-3 border-t border-ink-100 pt-3">
                  <div>
                    <p className="text-[11px] font-medium text-ink-700">Lead capture</p>
                    <p className="text-[10px] leading-relaxed text-ink-400">
                      Ask for a name and email before the conversation starts.
                    </p>
                  </div>
                  <Switch
                    aria-label="Lead capture"
                    checked={config.lead_capture}
                    onCheckedChange={(value) => update({ lead_capture: value })}
                  />
                </div>
              </TabsContent>

              <TabsContent value="deploy" className="space-y-3 pt-3">
                {chatKey ? (
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="deploy-link" className="text-[11px]">
                        Public link
                      </Label>
                      <Input id="deploy-link" readOnly value={href} className="h-8 text-[10.5px]" />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void copy(href, "Link")}
                        className="h-7 text-[10.5px]"
                      >
                        Copy link
                      </Button>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="deploy-embed" className="text-[11px]">
                        Embed
                      </Label>
                      <Textarea
                        id="deploy-embed"
                        readOnly
                        rows={3}
                        value={embed}
                        className="font-mono text-[10px]"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void copy(embed, "Embed")}
                        className="h-7 text-[10.5px]"
                      >
                        Copy embed
                      </Button>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="deploy-bubble" className="text-[11px]">
                        Floating bubble
                      </Label>
                      <Textarea
                        id="deploy-bubble"
                        readOnly
                        rows={3}
                        value={bubble}
                        className="font-mono text-[10px]"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void copy(bubble, "Bubble code")}
                        className="h-7 text-[10.5px]"
                      >
                        Copy bubble code
                      </Button>
                    </div>
                    <div className="space-y-1.5 border-t border-ink-100 pt-3">
                      <Label htmlFor="widget-domains" className="text-[11px]">
                        Allowed domains
                      </Label>
                      <Textarea
                        id="widget-domains"
                        rows={4}
                        maxLength={2000}
                        placeholder={"northwind.com\n*.northwind.com"}
                        value={config.allowed_domains}
                        onChange={(event) => update({ allowed_domains: event.target.value })}
                        className="font-mono text-[10.5px]"
                      />
                      <p className="text-[10px] leading-relaxed text-ink-400">
                        One domain per line. Leave empty to allow any site. Wildcards like
                        <span className="font-mono"> *.example.com</span> are supported.
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="text-[11px] leading-relaxed text-ink-500">
                    Enable the public chat link in{" "}
                    <Link href={`/dashboard/${agent}/channels`} className="text-brand-dark underline">
                      Channels
                    </Link>{" "}
                    to get embed codes.
                  </p>
                )}
              </TabsContent>
            </Tabs>
          </Card>

          <Preview config={config} />
        </div>
      )}

      {config && (
        <p className="text-[10.5px] text-ink-400">
          Changes are previewed instantly. Save to publish them to the live widget.
        </p>
      )}
    </div>
  );
}
