"use client";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Badge, Button, Field, Input, Modal, PageHeader, Select, Spinner, Table, Td, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { date, pretty } from "@/lib/format";
import { ALL_ROLES, type District, type User, type Warehouse } from "@/lib/types";

export default function Members() {
  const { user: me } = useAuth();
  const toast = useToast();
  const isAdmin = me?.role === "SUPER_ADMIN";
  const [users, setUsers] = useState<User[] | null>(null);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [tree, setTree] = useState<District[]>([]);
  const [edit, setEdit] = useState<User | null>(null);
  const [form, setForm] = useState({ role: "CUSTOMER", isActive: true, districtId: "", mandalId: "", villageId: "", monthlyTarget: "", phone: "", warehouseId: "", zoneIds: [] as string[] });
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [zones, setZones] = useState<{ id: string; name: string; color: string; isActive: boolean; warehouse?: { code: string } | null }[]>([]);

  const load = () => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (role) p.set("role", role);
    api<User[]>(`/users?${p}`).then(setUsers).catch((e) => toast(e.message, "error"));
  };
  useEffect(() => { load(); }, [role]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const r = new URLSearchParams(window.location.search).get("role");
    if (r && (ALL_ROLES as readonly string[]).includes(r)) setRole(r);
  }, []);
  useEffect(() => {
    api<District[]>("/locations").then(setTree).catch(() => {});
    if (isAdmin) {
      api<Warehouse[]>("/warehouses").then(setWarehouses).catch(() => {});
      api<typeof zones>("/zones").then(setZones).catch(() => {});
    }
  }, [isAdmin]);

  const open = (u: User) => {
    setEdit(u);
    setForm({ role: u.role, isActive: u.isActive, districtId: u.districtId ?? "", mandalId: u.mandalId ?? "", villageId: u.villageId ?? "", monthlyTarget: u.monthlyTarget ? String(Number(u.monthlyTarget)) : "", phone: u.phone ?? "", warehouseId: u.warehouseId ?? "", zoneIds: u.deliveryZones?.map((z) => z.id) ?? [] });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api(`/users/${edit!.id}`, {
        method: "PATCH",
        body: {
          role: form.role, isActive: form.isActive,
          districtId: form.districtId || null, mandalId: form.mandalId || null, villageId: form.villageId || null,
          monthlyTarget: form.monthlyTarget ? Number(form.monthlyTarget) : null,
          ...(form.phone ? { phone: form.phone } : {}),
          ...(form.role === "WAREHOUSE_MANAGER" ? { warehouseId: form.warehouseId || null } : {}),
          ...(form.role === "DELIVERY_PARTNER" ? { zoneIds: form.zoneIds } : {}),
        },
      });
      toast("Member updated");
      setEdit(null);
      load();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const mandals = tree.find((d) => d.id === form.districtId)?.mandals ?? [];
  const villages = mandals.find((m) => m.id === form.mandalId)?.villages ?? [];
  const roleColor = (r: string) => (r === "SUPER_ADMIN" ? "red" : r === "CUSTOMER" ? "gray" : r === "SALES_ASSOCIATE" ? "yellow" : "green");

  return (
    <div>
      <PageHeader title="Members" sub={isAdmin ? "Assign roles and areas. New users join as Customer after Google login." : "People in your area"} />
      <div className="mb-4 flex flex-wrap gap-2">
        <form onSubmit={(e) => { e.preventDefault(); load(); }} className="relative min-w-56 flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email, phone or referral ID" className="pl-9" />
        </form>
        <Select value={role} onChange={(e) => setRole(e.target.value)} className="w-auto" aria-label="Role">
          <option value="">All roles</option>
          {ALL_ROLES.map((r) => <option key={r} value={r}>{pretty(r)}</option>)}
        </Select>
      </div>
      {!users ? <Spinner /> : (
        <Table head={["Member", "Role", "Area", "Referral ID", "Orders / Referrals", "Joined", ""]} empty={!users.length}>
          {users.map((u) => (
            <tr key={u.id} className={u.isActive ? "" : "opacity-50"}>
              <Td><p className="font-medium">{u.name}</p><p className="text-xs text-gray-500">{u.email}{u.phone ? ` · ${u.phone}` : ""}</p></Td>
              <Td><Badge color={roleColor(u.role)}>{pretty(u.role)}</Badge>{!u.isActive && <Badge color="red" className="ml-1">Disabled</Badge>}</Td>
              <Td className="text-xs">
                {[u.village?.name, u.mandal?.name, u.district?.name].filter(Boolean).join(", ") || (u.role === "WAREHOUSE_MANAGER" || u.role === "DELIVERY_PARTNER" ? "" : "—")}
                {u.role === "WAREHOUSE_MANAGER" && <p className="text-gray-600">Warehouse: {u.warehouse ? `${u.warehouse.name} (${u.warehouse.code})` : "Head office – all warehouses"}</p>}
                {u.role === "DELIVERY_PARTNER" && (
                  <p className={u.deliveryZones?.length ? "text-gray-600" : "font-medium text-red-600"}>Zones: {u.deliveryZones?.length ? u.deliveryZones.map((z) => z.name).join(", ") : "No zones – cannot be assigned orders"}</p>
                )}
              </Td>
              <Td className="font-mono text-xs">{u.referralCode}</Td>
              <Td>{u._count?.orders ?? 0} / {u._count?.referrals ?? 0}</Td>
              <Td>{date(u.createdAt)}</Td>
              <Td>{isAdmin && <Button size="sm" variant="secondary" onClick={() => open(u)}>Manage</Button>}</Td>
            </tr>
          ))}
        </Table>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={`Manage ${edit?.name ?? ""}`}>
        <form onSubmit={save} className="space-y-3">
          <Field label="Role">
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ALL_ROLES.map((r) => <option key={r} value={r}>{pretty(r)}</option>)}
            </Select>
          </Field>
          {form.role === "WAREHOUSE_MANAGER" && (
            <Field label="Warehouse" hint="They see and dispatch only this warehouse's orders. Leave empty for head office (all warehouses).">
              <Select value={form.warehouseId} onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}>
                <option value="">Head office – all warehouses</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name} ({w.code}){w.isActive ? "" : " – inactive"}</option>)}
              </Select>
            </Field>
          )}
          {form.role === "DELIVERY_PARTNER" && (
            <div className="rounded-xl border border-brand-100 bg-brand-50 p-3">
              <p className="text-sm font-semibold">Delivery zones</p>
              <p className="mb-2 text-xs text-gray-600">This partner can only be given orders from the zones ticked here.</p>
              {zones.length === 0 ? <p className="text-xs text-gray-600">No zones yet – draw them in Delivery zones.</p> : (
                <div className="grid max-h-48 gap-1 overflow-auto sm:grid-cols-2">
                  {zones.map((z) => (
                    <label key={z.id} className="flex items-center gap-2 rounded-lg bg-white px-2 py-1.5 text-sm">
                      <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={form.zoneIds.includes(z.id)}
                        onChange={(e) => setForm({ ...form, zoneIds: e.target.checked ? [...form.zoneIds, z.id] : form.zoneIds.filter((x) => x !== z.id) })} />
                      <span className="h-3 w-3 rounded" style={{ background: z.color }} />
                      <span className="truncate">{z.name}{z.warehouse ? ` · ${z.warehouse.code}` : ""}{z.isActive ? "" : " (inactive)"}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className="grid grid-cols-3 gap-2">
            <Field label="District">
              <Select value={form.districtId} onChange={(e) => setForm({ ...form, districtId: e.target.value, mandalId: "", villageId: "" })}>
                <option value="">—</option>{tree.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </Field>
            <Field label="Mandal">
              <Select value={form.mandalId} onChange={(e) => setForm({ ...form, mandalId: e.target.value, villageId: "" })}>
                <option value="">—</option>{mandals.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </Select>
            </Field>
            <Field label="Village">
              <Select value={form.villageId} onChange={(e) => setForm({ ...form, villageId: e.target.value })}>
                <option value="">—</option>{villages.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </Select>
            </Field>
          </div>
          <p className="text-xs text-gray-500">District manager → set district. Mandal coordinator → set mandal. Village coordinator → set village. Commission fees go to the coordinator of the order&apos;s village/mandal.</p>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Monthly sales target (₹)"><Input type="number" min={0} value={form.monthlyTarget} onChange={(e) => setForm({ ...form, monthlyTarget: e.target.value })} /></Field>
            <Field label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} pattern="[6-9][0-9]{9}" maxLength={10} /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Account active</label>
          <Button type="submit" className="w-full">Save</Button>
        </form>
      </Modal>
    </div>
  );
}
