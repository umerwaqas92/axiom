"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { LayoutTemplate, MoreHorizontal, Pencil, Plus, Trash2, Users } from "lucide-react";

import { Badge, Card, PageHeader } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Field = { name: string; label: string; type: string; required: boolean };
type Widget = {
  id: string;
  name: string;
  kind: "card" | "form";
  title: string;
  body: string;
  button_label: string;
  url: string;
  fields: Field[];
  enabled: boolean;
  submissions: number;
  created_at: string;
};
type Draft = {
  id?: string;
  name: string;
  kind: "card" | "form";
  title: string;
  body: string;
  button_label: string;
  url: string;
  fields: Field[];
  enabled: boolean;
};
type Submission = {
  id: number;
  values: Record<string, string>;
  conversation_id: string | null;
  created_at: string;
};

function newField(): Field {
  return { name: "", label: "", type: "text", required: true };
}

export default function WidgetsPage() {
  const { workspace } = useAuth();
  const { agent } = useParams<{ agent: string }>();
  const base = workspace ? `/v1/workspaces/${workspace.id}/agents/${agent}/widgets` : "";

  const [items, setItems] = useState<Widget[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState<Draft>();
  const [busy, setBusy] = useState(false);
  const [subsOf, setSubsOf] = useState<Widget>();
  const [subs, setSubs] = useState<Submission[]>([]);
  const [subsLoading, setSubsLoading] = useState(false);

  const load = useCallback(async () => {
    if (!base) return;
    setLoading(true);
    try {
      const result = await api<{ widgets: Widget[] }>(base);
      setItems(result.widgets || []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load widgets");
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setDraft({
      name: "",
      kind: "card",
      title: "",
      body: "",
      button_label: "Continue",
      url: "",
      fields: [],
      enabled: true,
    });
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!draft || !base) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api(draft.id ? `${base}/${draft.id}` : base, {
        method: draft.id ? "PUT" : "POST",
        body: JSON.stringify({
          name: draft.name,
          kind: draft.kind,
          title: draft.title,
          body: draft.body,
          button_label: draft.button_label,
          url: draft.kind === "card" ? draft.url : "",
          fields: draft.kind === "form" ? draft.fields : [],
          enabled: draft.enabled,
        }),
      });
      setDraft(undefined);
      setNotice(draft.id ? "Widget updated." : "Widget created.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save widget");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(item: Widget, enabled: boolean) {
    setItems((current) => current.map((row) => (row.id === item.id ? { ...row, enabled } : row)));
    try {
      await api(`${base}/${item.id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: item.name,
          kind: item.kind,
          title: item.title,
          body: item.body,
          button_label: item.button_label,
          url: item.url,
          fields: item.fields,
          enabled,
        }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update widget");
      setItems((current) => current.map((row) => (row.id === item.id ? { ...row, enabled: !enabled } : row)));
    }
  }

  async function remove(item: Widget) {
    if (!window.confirm(`Delete "${item.name}" and its submissions?`)) return;
    try {
      await api(`${base}/${item.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete widget");
    }
  }

  async function openSubmissions(item: Widget) {
    setSubsOf(item);
    setSubs([]);
    setSubsLoading(true);
    try {
      const result = await api<{ submissions: Submission[] }>(`${base}/${item.id}/submissions`);
      setSubs(result.submissions || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load submissions");
    } finally {
      setSubsLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1100px] space-y-4">
      <PageHeader
        title="Widgets"
        description="In-chat cards and forms the agent can show when it calls an action."
        actions={
          <Button
            size="sm"
            onClick={openCreate}
            className="h-8 gap-1.5 bg-ink-900 text-[11px] text-white hover:bg-ink-800"
          >
            <Plus className="h-3.5 w-3.5" /> Create widget
          </Button>
        }
      />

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

      <Card className="flex items-start gap-3 p-4">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
          <LayoutTemplate className="h-4 w-4" />
        </span>
        <div>
          <p className="text-[11.5px] font-medium">How widgets appear</p>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-500">
            Create a widget, then add an action of type <strong>Show widget</strong> pointing at it.
            When the agent calls that action during a chat, the card or form renders under its reply.
            Form submissions are stored here.
          </p>
        </div>
      </Card>

      {loading ? (
        <Card className="p-8 text-center text-[12px] text-ink-400">Loading widgets…</Card>
      ) : items.length === 0 ? (
        <Card className="grid place-items-center gap-3 px-6 py-12 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-ink-50 text-ink-500">
            <LayoutTemplate className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[13px] font-medium text-ink-700">No widgets yet</p>
            <p className="mt-1 max-w-md text-[11px] leading-relaxed text-ink-400">
              Build a pricing card, an order lookup form, or a callback request. Then expose it to the
              agent with a “Show widget” action.
            </p>
          </div>
          <Button size="sm" onClick={openCreate} className="gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Create widget
          </Button>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <Card key={item.id} className="flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-md border border-ink-200 bg-ink-50 text-ink-500">
                  {item.kind === "form" ? <Users className="h-3.5 w-3.5" /> : <LayoutTemplate className="h-3.5 w-3.5" />}
                </span>
                <div className="flex items-center gap-1.5">
                  <Badge tone={item.kind === "form" ? "violet" : "accent"}>
                    {item.kind === "form" ? "Form" : "Card"}
                  </Badge>
                  <Switch
                    aria-label={`Enable ${item.name}`}
                    checked={item.enabled}
                    onCheckedChange={(value) => void toggle(item, value)}
                  />
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label="Widget actions" className="h-7 w-7">
                        <MoreHorizontal className="h-3.5 w-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem
                        onClick={() =>
                          setDraft({
                            id: item.id,
                            name: item.name,
                            kind: item.kind,
                            title: item.title,
                            body: item.body,
                            button_label: item.button_label,
                            url: item.url,
                            fields: item.fields,
                            enabled: item.enabled,
                          })
                        }
                      >
                        <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => void openSubmissions(item)}>
                        <Users className="mr-2 h-3.5 w-3.5" /> Submissions ({item.submissions})
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => void remove(item)} className="text-red-700 focus:text-red-700">
                        <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
              <p className="mt-2 text-[12.5px] font-medium">{item.title}</p>
              <p className="mt-0.5 line-clamp-2 flex-1 text-[10.5px] leading-relaxed text-ink-500">
                {item.body || "No description"}
              </p>
              <div className="mt-3 flex items-center justify-between border-t border-ink-100 pt-2 text-[9.5px] text-ink-400">
                <span>{item.kind === "form" ? `${item.fields.length} fields` : item.button_label}</span>
                <span>{item.submissions} submission{item.submissions === 1 ? "" : "s"}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!draft} onOpenChange={(open) => !open && !busy && setDraft(undefined)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit widget" : "Create widget"}</DialogTitle>
            <DialogDescription>
              Cards link out; forms collect values and store them as submissions.
            </DialogDescription>
          </DialogHeader>
          {draft && (
            <form onSubmit={save} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="widget-name">Internal name</Label>
                  <Input
                    id="widget-name"
                    required
                    maxLength={80}
                    placeholder="Pricing card"
                    value={draft.name}
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="widget-kind">Type</Label>
                  <Select
                    value={draft.kind}
                    onValueChange={(value) => setDraft({ ...draft, kind: value as "card" | "form" })}
                  >
                    <SelectTrigger id="widget-kind" aria-label="Widget type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="card">Card</SelectItem>
                      <SelectItem value="form">Form</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="widget-title">Title</Label>
                <Input
                  id="widget-title"
                  required
                  maxLength={120}
                  value={draft.title}
                  onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="widget-body">Body</Label>
                <Textarea
                  id="widget-body"
                  rows={3}
                  maxLength={600}
                  value={draft.body}
                  onChange={(event) => setDraft({ ...draft, body: event.target.value })}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="widget-button">Button label</Label>
                  <Input
                    id="widget-button"
                    maxLength={60}
                    value={draft.button_label}
                    onChange={(event) => setDraft({ ...draft, button_label: event.target.value })}
                  />
                </div>
                {draft.kind === "card" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="widget-url">Link (optional)</Label>
                    <Input
                      id="widget-url"
                      placeholder="https://example.com/pricing"
                      value={draft.url}
                      onChange={(event) => setDraft({ ...draft, url: event.target.value })}
                    />
                  </div>
                )}
              </div>

              {draft.kind === "form" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Fields</Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setDraft({ ...draft, fields: [...draft.fields, newField()] })}
                      className="h-6 gap-1 text-[10px]"
                    >
                      <Plus className="h-3 w-3" /> Add field
                    </Button>
                  </div>
                  {draft.fields.length === 0 && (
                    <p className="text-[10px] text-ink-400">Add at least one field.</p>
                  )}
                  {draft.fields.map((field, index) => (
                    <div key={index} className="grid gap-2 rounded-lg border border-ink-200 p-3 sm:grid-cols-[1fr_120px_auto_auto] sm:items-end">
                      <div className="space-y-1">
                        <Label htmlFor={`field-label-${index}`} className="text-[10px]">
                          Label
                        </Label>
                        <Input
                          id={`field-label-${index}`}
                          required
                          value={field.label}
                          onChange={(event) =>
                            setDraft({
                              ...draft,
                              fields: draft.fields.map((item, itemIndex) =>
                                itemIndex === index ? { ...item, label: event.target.value } : item
                              ),
                            })
                          }
                          className="h-8 text-[11px]"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`field-type-${index}`} className="text-[10px]">
                          Type
                        </Label>
                        <Select
                          value={field.type}
                          onValueChange={(value) =>
                            setDraft({
                              ...draft,
                              fields: draft.fields.map((item, itemIndex) =>
                                itemIndex === index ? { ...item, type: value } : item
                              ),
                            })
                          }
                        >
                          <SelectTrigger id={`field-type-${index}`} aria-label={`Field ${index + 1} type`} className="h-8 text-[11px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="text">Text</SelectItem>
                            <SelectItem value="email">Email</SelectItem>
                            <SelectItem value="tel">Phone</SelectItem>
                            <SelectItem value="number">Number</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-center gap-1.5 pb-1.5">
                        <Checkbox
                          id={`field-required-${index}`}
                          checked={field.required}
                          onCheckedChange={(value) =>
                            setDraft({
                              ...draft,
                              fields: draft.fields.map((item, itemIndex) =>
                                itemIndex === index ? { ...item, required: value === true } : item
                              ),
                            })
                          }
                        />
                        <Label htmlFor={`field-required-${index}`} className="text-[10px] font-normal">
                          Required
                        </Label>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove field ${index + 1}`}
                        onClick={() =>
                          setDraft({ ...draft, fields: draft.fields.filter((_, itemIndex) => itemIndex !== index) })
                        }
                        className="mb-0.5 h-7 w-7 text-ink-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between rounded-lg border border-ink-100 px-3 py-2.5">
                <div>
                  <p className="text-[11.5px] font-medium">Enabled</p>
                  <p className="text-[10px] text-ink-400">Disabled widgets are not returned by actions.</p>
                </div>
                <Switch
                  aria-label="Enabled"
                  checked={draft.enabled}
                  onCheckedChange={(value) => setDraft({ ...draft, enabled: value })}
                />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDraft(undefined)} disabled={busy}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={
                    busy ||
                    !draft.name.trim() ||
                    !draft.title.trim() ||
                    (draft.kind === "form" && draft.fields.length === 0)
                  }
                >
                  {busy ? "Saving…" : draft.id ? "Save changes" : "Create widget"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!subsOf} onOpenChange={(open) => !open && setSubsOf(undefined)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Submissions · {subsOf?.name}</DialogTitle>
            <DialogDescription>Values visitors submitted through this form.</DialogDescription>
          </DialogHeader>
          {subsLoading ? (
            <p className="py-6 text-center text-[12px] text-ink-400">Loading submissions…</p>
          ) : subs.length === 0 ? (
            <p className="py-6 text-center text-[12px] text-ink-400">No submissions yet.</p>
          ) : (
            <ul className="max-h-[60vh] space-y-2 overflow-y-auto">
              {subs.map((submission) => (
                <li key={submission.id} className="rounded-lg border border-ink-100 p-3">
                  <p className="text-[9.5px] text-ink-400">
                    {new Date(submission.created_at).toLocaleString()}
                  </p>
                  <dl className="mt-1 grid gap-x-4 gap-y-1 sm:grid-cols-2">
                    {Object.entries(submission.values).map(([key, value]) => (
                      <div key={key} className="flex gap-1.5 text-[10.5px]">
                        <dt className="font-medium text-ink-600">{key}:</dt>
                        <dd className="min-w-0 truncate text-ink-500">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
