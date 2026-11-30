"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Bell,
  Blocks,
  BookOpen,
  Bot,
  Building2,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Database,
  FlaskConical,
  Gauge,
  LifeBuoy,
  LogOut,
  MessagesSquare,
  Play,
  Plus,
  Radio,
  Search,
  Settings,
  Users,
  Workflow,
  Zap,
  CreditCard,
  KeyRound,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  Target,
  Mic,
} from "lucide-react";

import { LogoMark } from "../icons";
import { AgentDialog, AGENT_ROLES } from "@/components/dashboard/agent-dialog";
import {
  Panel,
  PanelContent,
  PanelDescription,
  PanelTitle,
} from "@/components/dashboard/panel";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { api } from "@/lib/api";
import { useAgents } from "@/lib/agents";
import { initials, useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
};

const ROLES = AGENT_ROLES;

function buildNav(agentId: string) {
  const at = (page: string) => (agentId ? `/dashboard/${agentId}/${page}` : "/dashboard");
  return {
    primary: [
      { label: "Backstage", href: at("backstage"), icon: Sparkles },
      { label: "Playground", href: at("playground"), icon: Play },
    ] as NavItem[],
    build: [
      { label: "Instructions", href: at("instructions"), icon: BookOpen },
      { label: "Data Sources", href: at("sources"), icon: Database },
      { label: "Suggestions", href: at("sources/suggestions"), icon: Lightbulb },
      { label: "Actions", href: at("actions"), icon: Zap },
      { label: "Procedures", href: at("procedures"), icon: Workflow },
      { label: "Voice", href: at("voice"), icon: Mic },
      { label: "Missions", href: at("missions"), icon: Target },
      { label: "Guardrails", href: at("guardrails"), icon: ShieldCheck },
    ] as NavItem[],
    operate: [
      { label: "Conversations", href: at("conversations"), icon: MessagesSquare },
      { label: "Analytics", href: at("analytics"), icon: BarChart3 },
      { label: "Tests", href: at("tests"), icon: FlaskConical },
      { label: "Contacts", href: at("contacts"), icon: Users },
      { label: "Channels", href: at("channels"), icon: Radio },
      { label: "Integrations", href: at("integrations"), icon: Blocks },
      { label: "Helpdesk", href: "/dashboard/helpdesk", icon: LifeBuoy },
    ] as NavItem[],
    settings: [{ label: "Settings", href: at("settings"), icon: Settings }] as NavItem[],
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function itemActive(pathname: string, href: string) {
  if (href.endsWith("/sources") && pathname.startsWith(href + "/suggestions")) return false;
  return pathname === href || pathname.startsWith(href + "/");
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, workspace, workspaces, selectWorkspace, signOut } = useAuth();
  const { agents, refresh, loading: agentsLoading } = useAgents();

  const [publishing, setPublishing] = useState(false);
  const [publishMessage, setPublishMessage] = useState("");
  const [newOpen, setNewOpen] = useState(false);
  // The sidebar writes `sidebar_state` to a cookie; read it so the collapsed
  // rail survives a reload.
  const [sidebarDefaultOpen] = useState(() => {
    if (typeof document === "undefined") return true;
    return !document.cookie.split("; ").includes("sidebar_state=false");
  });

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((open) => !open);
        setSearchText("");
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  const planLabel = workspace
    ? workspace.plan.charAt(0).toUpperCase() + workspace.plan.slice(1)
    : "Free";

  const segments = pathname.split("/").filter(Boolean);
  const STANDALONE = ["workspace", "helpdesk", "usage", "billing", "api-keys"];
  const agentId =
    segments[0] === "dashboard" &&
    segments[1] &&
    UUID.test(segments[1]) &&
    !STANDALONE.includes(segments[1])
      ? segments[1]
      : "";
  const currentAgent = agents.find((a) => a.id === agentId) ?? agents[0] ?? null;
  const nav = buildNav(currentAgent?.id ?? agentId);

  const pageSegment = segments[segments.length - 1] ?? "";
  const standalone: Record<string, string> = {
    workspace: "Members",
    usage: "Usage",
    billing: "Billing",
    "api-keys": "API keys",
    helpdesk: "Helpdesk",
  };
  const pageTitle =
    pathname === "/dashboard"
      ? "Agents"
      : standalone[segments[1]] ??
        pageSegment.charAt(0).toUpperCase() + pageSegment.slice(1).replace(/-/g, " ");

  const destinations = [
    { label: "Agents", href: "/dashboard" },
    ...Object.values(nav).flat().filter((item) => currentAgent || item.href === "/dashboard/helpdesk"),
    ...Object.entries(standalone).filter(([slug]) => slug !== "helpdesk").map(([slug, label]) => ({ label, href: "/dashboard/" + slug })),
    ...agents.map((agent) => ({ label: agent.name, href: `/dashboard/${agent.id}/playground` })),
  ].filter((item) => item.label.toLowerCase().includes(searchText.trim().toLowerCase()));

  async function publish() {
    if (!workspace || !agentId || publishing) return;
    setPublishing(true);
    setPublishMessage("");
    try {
      const version = await api<{version: number}>(`/v1/workspaces/${workspace.id}/agents/${agentId}/publish`, { method: "POST" });
      setPublishMessage(`Published v${version.version}`);
      await refresh();
    } catch (error) {
      setPublishMessage(error instanceof Error ? error.message : "Publication failed");
    } finally {
      setPublishing(false);
    }
  }

  return (
    <TooltipProvider delayDuration={0}>
      <SidebarProvider defaultOpen={sidebarDefaultOpen}>
        <Sidebar collapsible="icon" className="border-r border-sidebar-border">
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <SidebarMenuButton
                      size="lg"
                      tooltip={`${workspace?.name ?? "Workspace"} · ${planLabel}`}
                      aria-label={`Workspace: ${workspace?.name ?? "none"}`}
                      className="data-[state=open]:bg-sidebar-accent"
                    >
                      <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                        <span className="text-[13px] font-semibold">
                          {(workspace?.name ?? "A").charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="grid flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
                        <span className="truncate text-[12.5px] font-medium">
                          {workspace?.name ?? "Workspace"}
                        </span>
                        <span className="truncate text-[10px] text-muted-foreground">
                          {planLabel} plan
                        </span>
                      </div>
                      <ChevronsUpDown className="ml-auto size-4 opacity-60 group-data-[collapsible=icon]:hidden" />
                    </SidebarMenuButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" side="right" className="w-60">
                    <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
                    {workspaces.map((w) => (
                      <DropdownMenuItem
                        key={w.id}
                        onSelect={() => selectWorkspace(w.id)}
                        className="gap-2"
                      >
                        <span className="flex-1 truncate">{w.name}</span>
                        <span className="text-[9px] uppercase tracking-wider text-muted-foreground">
                          {w.role}
                        </span>
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/workspace">Workspace settings</Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </SidebarMenuItem>
            </SidebarMenu>

            <SidebarGroup className="p-0">
              <SidebarMenu>
                <SidebarMenuItem>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <SidebarMenuButton
                        tooltip={currentAgent?.name ?? "No agents yet"}
                        aria-label={`Agent: ${currentAgent?.name ?? "none"}`}
                        className="border border-sidebar-border bg-background data-[state=open]:bg-sidebar-accent"
                      >
                        <Bot className="size-4" />
                        <span className="truncate">
                          {currentAgent?.name ??
                            (agentsLoading ? "Loading…" : "No agents yet")}
                        </span>
                        <ChevronDown className="ml-auto size-3.5 opacity-60 group-data-[collapsible=icon]:hidden" />
                      </SidebarMenuButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" side="right" className="w-60">
                      <DropdownMenuLabel>Agents</DropdownMenuLabel>
                      {agents.map((a) => (
                        <DropdownMenuItem key={a.id} asChild>
                          <Link
                            href={`/dashboard/${a.id}/playground`}
                            className="flex items-center gap-2"
                          >
                            <span className="flex-1 truncate">{a.name}</span>
                            <span className="text-[9px] uppercase tracking-wider text-muted-foreground">
                              {a.status === "live" ? "Live" : "Draft"}
                            </span>
                          </Link>
                        </DropdownMenuItem>
                      ))}
                      {!agentsLoading && agents.length === 0 && (
                        <DropdownMenuItem disabled>No agents in this workspace</DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link href="/dashboard">View all agents</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setNewOpen(true)}>
                        <Plus className="size-4" /> New agent
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          </SidebarHeader>

          <SidebarContent key={pathname} className="no-scrollbar">
            <SidebarGroup>
              <SidebarMenu>
                {nav.primary.map((item) => (
                  <NavLink key={item.label} item={item} pathname={pathname} />
                ))}
              </SidebarMenu>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel>Build</SidebarGroupLabel>
              <SidebarMenu>
                {nav.build.map((item) => (
                  <NavLink key={item.label} item={item} pathname={pathname} />
                ))}
              </SidebarMenu>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel>Operate</SidebarGroupLabel>
              <SidebarMenu>
                {nav.operate.map((item) => (
                  <NavLink key={item.label} item={item} pathname={pathname} />
                ))}
              </SidebarMenu>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel>Admin</SidebarGroupLabel>
              <SidebarMenu>
                {nav.settings.map((item) => (
                  <NavLink key={item.label} item={item} pathname={pathname} />
                ))}
              </SidebarMenu>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel>Workspace</SidebarGroupLabel>
              <SidebarMenu>
                <NavLink
                  item={{ label: "Usage", href: "/dashboard/usage", icon: Gauge }}
                  pathname={pathname}
                />
                <NavLink
                  item={{ label: "Billing", href: "/dashboard/billing", icon: CreditCard }}
                  pathname={pathname}
                />
                <NavLink
                  item={{ label: "API keys", href: "/dashboard/api-keys", icon: KeyRound }}
                  pathname={pathname}
                />
                <NavLink
                  item={{ label: "Members", href: "/dashboard/workspace", icon: Building2 }}
                  pathname={pathname}
                />
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip={`${planLabel} plan · 0 / 50 credits`}
                  aria-label={`${planLabel} plan, 0 of 50 credits`}
                  className="h-auto flex-col items-stretch gap-2 border border-sidebar-border bg-background py-2"
                >
                  <span className="flex items-center justify-between text-[10px] group-data-[collapsible=icon]:hidden">
                    <span className="font-medium">{planLabel} plan</span>
                    <span className="text-muted-foreground">0 / 50</span>
                  </span>
                  <span className="group-data-[collapsible=icon]:hidden">
                    <Progress value={8} className="h-1 bg-muted [&>div]:bg-primary" />
                  </span>
                  <span className="hidden text-[11px] font-medium group-data-[collapsible=icon]:grid group-data-[collapsible=icon]:place-items-center">
                    <Gauge className="size-4" />
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <Button
                  variant="outline"
                  size="sm"
                  aria-label="New agent"
                  onClick={() => setNewOpen(true)}
                  className="w-full justify-center gap-1.5 border-dashed text-[11px] group-data-[collapsible=icon]:px-0"
                >
                  <Plus className="size-3.5" />
                  <span className="group-data-[collapsible=icon]:hidden">New agent</span>
                </Button>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>

        <Panel open={searchOpen} onOpenChange={setSearchOpen}>
          <PanelContent>
            <PanelTitle>Search dashboard</PanelTitle>
            <PanelDescription>Find a page or agent in this workspace.</PanelDescription>
            <Input
              autoFocus
              aria-label="Search pages and agents"
              placeholder="Search pages and agents…"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
            />
            <div className="max-h-72 overflow-auto">
              {destinations.map((item) => <Link key={item.label + item.href} href={item.href} onClick={() => setSearchOpen(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-ink-100">{item.label}</Link>)}
              {destinations.length === 0 && <p className="p-2 text-sm">No matches.</p>}
            </div>
          </PanelContent>
        </Panel>
        <AgentDialog open={newOpen} onOpenChange={setNewOpen} />

        <SidebarInset className="bg-paper">
          <header className="sticky top-0 z-30 flex h-[52px] items-center gap-3 border-b border-ink-200/80 bg-paper/85 px-4 backdrop-blur-xl sm:px-6">
            <SidebarTrigger className="-ml-1 text-ink-500 hover:text-ink-900" />

            <div className="hidden min-w-0 items-center gap-1.5 text-[11.5px] text-ink-400 sm:flex">
              {pathname === "/dashboard" ? (
                <span className="font-medium text-ink-700">All agents</span>
              ) : STANDALONE.includes(segments[1] ?? "") ? (
                <span className="font-medium text-ink-700">{pageTitle}</span>
              ) : (
                <>
                  <Link href="/dashboard" className="hover:text-ink-700">
                    Agents
                  </Link>
                  {currentAgent && (
                    <>
                      <ChevronRight className="h-3 w-3" />
                      <Link
                        href={`/dashboard/${currentAgent.id}/playground`}
                        className="truncate font-medium text-ink-700"
                      >
                        {currentAgent.name}
                      </Link>
                    </>
                  )}
                  <ChevronRight className="h-3 w-3" />
                  <span className="truncate text-ink-500">{pageTitle}</span>
                </>
              )}
            </div>
            <span className="truncate text-[12px] font-medium text-ink-700 sm:hidden">
              {pageTitle}
            </span>

            <div className="ml-auto flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setSearchText(""); setSearchOpen(true); }}
                className="hidden h-8 w-[220px] justify-start gap-2 border-ink-200 bg-white px-2.5 text-[11px] font-normal text-ink-400 hover:border-ink-300 md:flex"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="flex-1 text-left">Search…</span>
                <kbd className="rounded border border-ink-200 px-1 py-px text-[9px]">⌘K</kbd>
              </Button>

              <Button
                variant="ghost"
                size="icon"
                aria-label="Notifications"
                className="h-8 w-8 text-ink-400 hover:text-ink-700"
              >
                <Bell className="h-4 w-4" />
              </Button>

              <div className="flex items-center gap-1.5">
                <span className="hidden text-[10.5px] text-ink-400 sm:inline" role="status">{publishMessage}</span>
                <Button
                  size="sm"
                  disabled={!agentId || !workspace || publishing}
                  onClick={publish}
                  className={cn(
                    "h-8 rounded-lg px-3 text-[11px] font-medium",
                    currentAgent?.status === "live" ? "bg-emerald-600 text-white hover:bg-emerald-600" : "bg-ink-900 hover:bg-ink-800"
                  )}
                >
                  {publishing ? "Publishing…" : "Publish"}
                </Button>
                {agentId && <a className="text-xs underline" href={`/dashboard/${agentId}/versions`}>History</a>}
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    aria-label="Account menu"
                    className="h-7 w-7 rounded-full p-0 text-[9px] font-semibold"
                  >
                    {initials(user?.name ?? "", user?.email ?? "")}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-normal">
                    <p className="truncate text-[12px] font-medium text-foreground">
                      {user?.name || "Signed in"}
                    </p>
                    <p className="truncate text-[10.5px] text-muted-foreground">{user?.email}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => void signOut()}>
                    <LogOut className="size-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <div className="min-h-[calc(100vh-52px)] p-4 sm:p-6">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}

function NavLink({
  item,
  pathname,
}: {
  item: NavItem;
  pathname: string;
}) {
  const Icon = item.icon;
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={itemActive(pathname, item.href)} tooltip={item.label}>
        <Link href={item.href} aria-label={item.label}>
          <Icon />
          <span>{item.label}</span>
          {item.badge && <span className="ml-auto text-[9px]">{item.badge}</span>}
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
