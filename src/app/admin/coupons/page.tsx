"use client";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Badge, Button, Field, Input, Modal, PageHeader, Pagination, SearchBox, Select, Table, Td, useToast } from "@/components/ui";
import { useClientPage } from "@/lib/paging";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { date, inr } from "@/lib/format";

interface Coupon { id: string; code: string; description?: string | null; discountType: "PERCENT" | "FLAT"; value: string; minOrder: string; maxDiscount?: string | null; maxUses?: number | null; usedCount: number; expiresAt?: string | null; isActive: boolean }

export default function Coupons() {
  const { user } = useAuth();
  const toast = useToast();
  const [list, setList] = useState<Coupon[]>([]);
  const [q, setQ] = useState("");
  const ql = q.trim().toLowerCase();
  // coupon list is small: load all, search the whole list, then page in the browser
  const pg = useClientPage(list.filter((c) => !ql || c.code.toLowerCase().includes(ql) || (c.description ?? "").toLowerCase().includes(ql)));
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ code: "", description: "", discountType: "PERCENT", value: "", minOrder: "", maxDiscount: "", maxUses: "", expiresAt: "" });
  const load = () => api<Coupon[]>("/coupons").then(setList).catch(() => {});
  useEffect(() => { load(); }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api("/coupons", {
        body: {
          code: f.code, description: f.description || undefined, discountType: f.discountType, value: Number(f.value),
          minOrder: f.minOrder ? Number(f.minOrder) : undefined, maxDiscount: f.maxDiscount ? Number(f.maxDiscount) : undefined,
          maxUses: f.maxUses ? Number(f.maxUses) : undefined, expiresAt: f.expiresAt ? new Date(f.expiresAt + "T23:59:59").toISOString() : undefined,
        },
      });
      toast("Coupon created");
      setOpen(false);
      load();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };
  const toggle = async (c: Coupon) => {
    await api(`/coupons/${c.id}`, { method: "PATCH", body: { isActive: !c.isActive } }).catch((e) => toast(e.message, "error"));
    load();
  };

  return (
    <div>
      <PageHeader title="Coupons" sub="Discount codes customers can apply at checkout"
        actions={user?.role === "SUPER_ADMIN" && <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New coupon</Button>} />
      <div className="mb-4 flex"><SearchBox value={q} onChange={setQ} placeholder="Coupon code or description" /></div>
      <Table head={["Code", "Discount", "Min order", "Used", "Expires", "Status", ""]} empty={!pg.items.length}>
        {pg.items.map((c) => (
          <tr key={c.id}>
            <Td className="font-mono font-bold">{c.code}<p className="font-sans text-xs font-normal text-gray-500">{c.description}</p></Td>
            <Td>{c.discountType === "PERCENT" ? `${Number(c.value)}%` : inr(c.value)}{c.maxDiscount ? ` (max ${inr(c.maxDiscount)})` : ""}</Td>
            <Td>{inr(c.minOrder)}</Td><Td>{c.usedCount}{c.maxUses ? ` / ${c.maxUses}` : ""}</Td><Td>{date(c.expiresAt)}</Td>
            <Td>{c.isActive ? <Badge color="green">Active</Badge> : <Badge>Off</Badge>}</Td>
            <Td>{user?.role === "SUPER_ADMIN" && <Button size="sm" variant="ghost" onClick={() => toggle(c)}>{c.isActive ? "Disable" : "Enable"}</Button>}</Td>
          </tr>
        ))}
      </Table>
      <Pagination page={pg.page} pages={pg.pages} total={pg.total} pageSize={pg.pageSize} onPage={pg.setPage} onPageSize={pg.setPageSize} />
      <Modal open={open} onClose={() => setOpen(false)} title="New coupon">
        <form onSubmit={save} className="grid grid-cols-2 gap-3">
          <Field label="Code"><Input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} required minLength={3} /></Field>
          <Field label="Type"><Select value={f.discountType} onChange={(e) => setF({ ...f, discountType: e.target.value })}><option value="PERCENT">% off</option><option value="FLAT">₹ flat off</option></Select></Field>
          <Field label="Value"><Input type="number" min={0} step="0.01" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} required /></Field>
          <Field label="Max discount ₹"><Input type="number" min={0} value={f.maxDiscount} onChange={(e) => setF({ ...f, maxDiscount: e.target.value })} /></Field>
          <Field label="Min order ₹"><Input type="number" min={0} value={f.minOrder} onChange={(e) => setF({ ...f, minOrder: e.target.value })} /></Field>
          <Field label="Max uses"><Input type="number" min={1} value={f.maxUses} onChange={(e) => setF({ ...f, maxUses: e.target.value })} /></Field>
          <Field label="Expires on"><Input type="date" value={f.expiresAt} onChange={(e) => setF({ ...f, expiresAt: e.target.value })} /></Field>
          <Field label="Description"><Input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          <Button type="submit" className="col-span-2">Create</Button>
        </form>
      </Modal>
    </div>
  );
}
