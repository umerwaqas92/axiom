import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DownloadIcon, PlusIcon, SearchIcon } from "@/components/dashboard/icons";
import { Avatar, Badge, Card, PageHeader } from "@/components/dashboard/ui";
import { contacts } from "@/lib/mock";

export default function ContactsPage() {
  return (
    <div className="mx-auto max-w-[1100px] space-y-4">
      <PageHeader
        title="Contacts"
        description="Known users, with attributes your actions can use."
        actions={
          <>
            <Button variant="outline" size="sm" className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-[10.5px] font-medium text-ink-600 h-auto">
              <DownloadIcon className="h-3 w-3" /> Import
            </Button>
            <Button variant="default" size="sm" className="inline-flex items-center gap-1.5 rounded-lg bg-ink-900 px-3 py-1.5 text-[10.5px] font-medium text-white h-auto">
              <PlusIcon className="h-3.5 w-3.5" /> Add contact
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Contacts", "1,204", "+48 this month"],
          ["Identified", "86%", "via JWT verification"],
          ["Attributes", "12", "plan, region, tier…"],
        ].map(([l, v, h]) => (
          <Card key={l} className="p-4">
            <p className="text-[10px] uppercase tracking-[0.12em] text-ink-400">{l}</p>
            <p className="mt-1 text-[20px] font-semibold tracking-[-0.03em]">{v}</p>
            <p className="text-[9.5px] text-ink-400">{h}</p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-200/80 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <p className="text-[11.5px] font-medium">All contacts</p>
            <Badge>1,204</Badge>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 rounded-lg border border-ink-200 px-2.5 py-1.5">
              <SearchIcon className="h-3.5 w-3.5 text-ink-400" />
              <Input placeholder="Search contacts" className="w-[130px] bg-transparent text-[10.5px] placeholder:text-ink-400 focus:outline-none h-auto border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"  />
            </div>
            <Button variant="outline" size="sm" className="rounded-lg border border-ink-200 px-2 py-1.5 text-[10px] text-ink-500 h-auto">
              Columns
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table className="min-w-[760px]">
            <TableHeader>
              <TableRow className="border-ink-200/70 text-[9px] uppercase tracking-[0.1em] text-ink-400 hover:bg-transparent">
                <TableHead className="h-8 w-8 px-4">
                  <Checkbox className="h-3 w-3" aria-label="Select all" />
                </TableHead>
                <TableHead className="h-8 px-3 font-medium">Name</TableHead>
                <TableHead className="h-8 px-3 font-medium">Email</TableHead>
                <TableHead className="h-8 px-3 font-medium">External ID</TableHead>
                <TableHead className="h-8 px-3 font-medium">Phone</TableHead>
                <TableHead className="h-8 px-3 font-medium">Plan</TableHead>
                <TableHead className="h-8 px-3 font-medium">Chats</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contacts.map((c) => (
                <TableRow key={c.external} className="border-ink-200/60">
                  <TableCell className="px-4 py-2.5">
                    <Checkbox className="h-3 w-3" aria-label={`Select ${c.name}`} />
                  </TableCell>
                  <TableCell className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <Avatar name={c.name} />
                      <span className="text-[10.5px] font-medium">{c.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="px-3 py-2.5 text-[10.5px] text-ink-500">{c.email}</TableCell>
                  <TableCell className="px-3 py-2.5 font-mono text-[9.5px] text-ink-500">{c.external}</TableCell>
                  <TableCell className="px-3 py-2.5 text-[10.5px] text-ink-500">{c.phone}</TableCell>
                  <TableCell className="px-3 py-2.5">
                    <Badge tone={c.plan === "Enterprise" ? "violet" : c.plan === "Pro" ? "accent" : "neutral"}>
                      {c.plan}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-3 py-2.5 text-[10.5px] text-ink-500">{c.conversations}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="flex items-center justify-between border-t border-ink-200/70 px-4 py-2.5 text-[9.5px] text-ink-400">
          <span>Showing 6 of 1,204</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="rounded border border-ink-200 px-2 py-0.5 h-auto">Previous</Button>
            <Button variant="outline" size="sm" className="rounded border border-ink-200 px-2 py-0.5 h-auto">Next</Button>
          </div>
        </div>
      </Card>

      <p className="text-[9.5px] leading-relaxed text-ink-400">
        Contacts belong to this agent. External ID is unique per agent; the same person on
        two agents is two records. Use identity verification to create and update contacts
        automatically.
      </p>
    </div>
  );
}
