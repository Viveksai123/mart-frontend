"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarClock, Plus, Users } from "lucide-react";
import { RequireAuth } from "@/components/RequireAuth";
import { StatusBadge } from "@/components/StatusBadge";
import { Button, Card, Empty, Field, Input, Modal, Select, Spinner, Textarea, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { can, useAuth } from "@/lib/auth";
import { dateTime } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import type { Village } from "@/lib/types";

export interface GroupRow {
  id: string; code: string; name: string; description?: string | null; status: string; closesAt: string; deliveryDate?: string | null;
  village?: { name: string } | null; coordinator: { name: string; phone?: string | null }; _count: { members: number; orders: number }; members: { id: string }[];
}

function GroupsInner() {
  const { user } = useAuth();
  const { t } = useLang();
  const toast = useToast();
  const router = useRouter();
  const [groups, setGroups] = useState<GroupRow[] | null>(null);
  const [villages, setVillages] = useState<Village[]>([]);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [form, setForm] = useState({ name: "", description: "", villageId: "", closesAt: "", deliveryDate: "" });
  const canCreate = can(user?.role, "VILLAGE_COORDINATOR", "MANDAL_COORDINATOR", "DISTRICT_MANAGER", "SALES_ASSOCIATE");

  const load = () => api<GroupRow[]>("/groups").then(setGroups).catch(() => setGroups([]));
  useEffect(() => {
    load();
    api<Village[]>("/locations/villages").then(setVillages).catch(() => {});
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api("/groups", {
        body: { ...form, villageId: form.villageId || undefined, description: form.description || undefined, closesAt: new Date(form.closesAt).toISOString(), deliveryDate: form.deliveryDate ? new Date(form.deliveryDate).toISOString() : undefined },
      });
      toast("Group order created");
      setOpen(false);
      load();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const findByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const g = await api<{ id: string }>(`/groups/code/${code.trim()}`);
      router.push(`/groups/${g.id}`);
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900">{t("groups")}</h1>
          <p className="text-sm text-gray-600">Families in a village order together, get bulk prices and one combined delivery. Each family pays its own bill.</p>
        </div>
        {canCreate && <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New group order</Button>}
      </div>
      <form onSubmit={findByCode} className="mb-5 flex max-w-sm gap-2">
        <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Have a group code? e.g. G7K3QX" aria-label="Group code" />
        <Button variant="outline" disabled={!code}>Open</Button>
      </form>
      {!groups ? <Spinner /> : groups.length === 0 ? (
        <Empty icon={<Users className="h-10 w-10" />} title="No open group orders right now" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {groups.map((g) => (
            <Link key={g.id} href={`/groups/${g.id}`}>
              <Card className="h-full transition hover:border-brand-500">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-lg font-bold">{g.name}</p>
                    <p className="text-sm text-gray-600">{g.village?.name ?? "Any village"} · Coordinator: {g.coordinator.name}</p>
                  </div>
                  <StatusBadge status={g.status} />
                </div>
                <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-700">
                  <span className="flex items-center gap-1"><Users className="h-4 w-4" /> {g._count.members} families</span>
                  <span className="flex items-center gap-1"><CalendarClock className="h-4 w-4" /> Closes {dateTime(g.closesAt)}</span>
                </div>
                {g.members.length > 0 && <p className="mt-2 text-xs font-semibold text-brand-700">You are in this group</p>}
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="New group order">
        <form onSubmit={create} className="space-y-3">
          <Field label="Group name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={3} placeholder="e.g. Kothapalli Monthly Groceries – Jan" /></Field>
          <Field label="Village">
            <Select value={form.villageId} onChange={(e) => setForm({ ...form, villageId: e.target.value })}>
              <option value="">— Select —</option>
              {villages.map((v) => <option key={v.id} value={v.id}>{v.name} – {v.mandal?.name}</option>)}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Order closing"><Input type="datetime-local" value={form.closesAt} onChange={(e) => setForm({ ...form, closesAt: e.target.value })} required /></Field>
            <Field label="Delivery date"><Input type="date" value={form.deliveryDate} onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })} /></Field>
          </div>
          <Field label="Description"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <Button type="submit" className="w-full">Create</Button>
        </form>
      </Modal>
    </div>
  );
}

export default function GroupsPage() {
  return <RequireAuth><GroupsInner /></RequireAuth>;
}
