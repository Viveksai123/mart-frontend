"use client";
import { useEffect, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { Badge, Button, Field, Input, Modal, PageHeader, Select, Spinner, Table, Td, Textarea, useToast, Pagination, SearchBox } from "@/components/ui";
import { useDebounced, usePaged } from "@/lib/paging";
import { api } from "@/lib/api";
import { discountPct, inr } from "@/lib/format";
import type { Category, Product } from "@/lib/types";

const empty = { name: "", nameTe: "", description: "", categoryId: "", unit: "1 kg", mrp: "", price: "", groupPrice: "", purchasePrice: "", lowStockThreshold: "10", sku: "", barcode: "", imageUrl: "", isActive: true, commissionEligible: true };

export default function AdminProducts() {
  const toast = useToast();
  const [cats, setCats] = useState<Category[]>([]);
  const [edit, setEdit] = useState<Product | "new" | null>(null);
  const [form, setForm] = useState(empty);
  const [catOpen, setCatOpen] = useState(false);
  const [cat, setCat] = useState({ name: "", nameTe: "", icon: "" });
  const [filter, setFilter] = useState("");

  const [q, setQ] = useState("");
  const paged = usePaged<Product>("/products", { all: "1", categoryId: filter, q: useDebounced(q).trim() });
  const load = paged.reload;
  useEffect(() => {
    api<Category[]>("/categories").then(setCats);
  }, []);

  const open = (p: Product | "new") => {
    setEdit(p);
    setForm(p === "new" ? { ...empty, categoryId: cats[0]?.id ?? "" } : {
      name: p.name, nameTe: p.nameTe ?? "", description: p.description ?? "", categoryId: p.categoryId, unit: p.unit, mrp: p.mrp, price: p.price,
      groupPrice: p.groupPrice ?? "", purchasePrice: p.purchasePrice ?? "", lowStockThreshold: String(p.lowStockThreshold), sku: p.sku, barcode: p.barcode ?? "",
      imageUrl: p.imageUrl ?? "", isActive: p.isActive, commissionEligible: p.commissionEligible,
    });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = (v: string) => (v === "" ? undefined : Number(v));
    const body = {
      ...form, mrp: Number(form.mrp), price: Number(form.price), groupPrice: num(form.groupPrice), purchasePrice: num(form.purchasePrice),
      lowStockThreshold: Number(form.lowStockThreshold), nameTe: form.nameTe || undefined, description: form.description || undefined,
      sku: form.sku || undefined, imageUrl: form.imageUrl || undefined, barcode: form.barcode,
    };
    try {
      if (edit === "new") await api("/products", { body });
      else await api(`/products/${edit!.id}`, { method: "PATCH", body });
      toast("Product saved");
      setEdit(null);
      load();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const addCat = async () => {
    try {
      await api("/categories", { body: { ...cat, sortOrder: cats.length + 1 } });
      setCats(await api<Category[]>("/categories"));
      setCatOpen(false);
      setCat({ name: "", nameTe: "", icon: "" });
      toast("Category added");
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const f = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });
  const list = paged.items;

  return (
    <div>
      <PageHeader title="Products" sub="Set MRP, selling price and bulk (group) price for every item"
        actions={<>
          <Button variant="outline" onClick={() => setCatOpen(true)}>Add category</Button>
          <Button onClick={() => open("new")}><Plus className="h-4 w-4" /> Add product</Button>
        </>} />
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchBox value={q} onChange={setQ} placeholder="Product name, Telugu name, SKU or barcode" />
        <Select value={filter} onChange={(e) => setFilter(e.target.value)} className="w-auto" aria-label="Category filter">
          <option value="">All categories</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </div>
      {!list ? <Spinner /> : (
        <Table head={["Item", "Unit", "MRP", "Selling", "Group", "Margin", "Stock", ""]} empty={!list.length}>
          {list.map((p) => {
            const margin = p.purchasePrice ? Number(p.price) - Number(p.purchasePrice) : null;
            return (
              <tr key={p.id} className={p.isActive ? "" : "opacity-50"}>
                <Td><p className="font-medium">{p.name}</p><p className="text-xs text-gray-500">{p.nameTe} · {p.sku}</p></Td>
                <Td>{p.unit}</Td><Td className="text-gray-500">{inr(p.mrp)}</Td>
                <Td className="font-semibold">{inr(p.price)} {discountPct(p.mrp, p.price) > 0 && <Badge color="yellow">{discountPct(p.mrp, p.price)}%</Badge>}</Td>
                <Td>{p.groupPrice ? inr(p.groupPrice) : "—"}</Td>
                <Td>{margin !== null ? <span className={margin < 0 ? "text-red-600" : "text-brand-700"}>{inr(margin)}</span> : "—"}</Td>
                <Td>{p.stock <= p.lowStockThreshold ? <Badge color="red">{p.stock}</Badge> : p.stock}</Td>
                <Td><Button size="sm" variant="ghost" onClick={() => open(p)} aria-label={`Edit ${p.name}`}><Pencil className="h-4 w-4" /></Button></Td>
              </tr>
            );
          })}
        </Table>
      )}
      <Pagination page={paged.page} pages={paged.pages} total={paged.total} pageSize={paged.pageSize} onPage={paged.setPage} onPageSize={paged.setPageSize} loading={paged.loading} />

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit === "new" ? "Add product" : "Edit product"} wide>
        <form onSubmit={save} className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2"><Field label="Name (English)"><Input value={form.name} onChange={f("name")} required /></Field></div>
          <Field label="Name (Telugu)"><Input value={form.nameTe} onChange={f("nameTe")} /></Field>
          <Field label="Category"><Select value={form.categoryId} onChange={f("categoryId")} required>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
          <Field label="Unit / pack size"><Input value={form.unit} onChange={f("unit")} required placeholder="1 kg, 500 g" /></Field>
          <Field label="Low-stock alert at"><Input type="number" min={0} value={form.lowStockThreshold} onChange={f("lowStockThreshold")} /></Field>
          <Field label="MRP (₹)"><Input type="number" step="0.01" min={0} value={form.mrp} onChange={f("mrp")} required /></Field>
          <Field label="Selling price (₹)"><Input type="number" step="0.01" min={0} value={form.price} onChange={f("price")} required /></Field>
          <Field label="Group / bulk price (₹)"><Input type="number" step="0.01" min={0} value={form.groupPrice} onChange={f("groupPrice")} /></Field>
          <Field label="Purchase price (₹)"><Input type="number" step="0.01" min={0} value={form.purchasePrice} onChange={f("purchasePrice")} /></Field>
          <Field label="SKU"><Input value={form.sku} onChange={f("sku")} placeholder="Auto" /></Field>
          <Field label="Barcode"><Input value={form.barcode} onChange={f("barcode")} placeholder="Scan or type" /></Field>
          <div className="sm:col-span-3"><Field label="Image URL (optional)"><Input value={form.imageUrl} onChange={f("imageUrl")} /></Field></div>
          <div className="sm:col-span-3"><Field label="Description"><Textarea value={form.description} onChange={f("description")} rows={2} /></Field></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active (visible in shop)</label>
          <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={form.commissionEligible} onChange={(e) => setForm({ ...form, commissionEligible: e.target.checked })} /> Eligible for referral commission <span className="text-xs text-gray-500">(only used if referral rewards are turned on in Settings – off by default)</span></label>
          <Button type="submit" className="sm:col-span-3">Save product</Button>
          {edit !== "new" && <p className="text-xs text-gray-500 sm:col-span-3">Stock is changed from Warehouse (stock in / purchase orders), not here.</p>}
        </form>
      </Modal>

      <Modal open={catOpen} onClose={() => setCatOpen(false)} title="Add category">
        <div className="space-y-3">
          <Field label="Name"><Input value={cat.name} onChange={(e) => setCat({ ...cat, name: e.target.value })} /></Field>
          <Field label="Telugu name"><Input value={cat.nameTe} onChange={(e) => setCat({ ...cat, nameTe: e.target.value })} /></Field>
          <Field label="Short icon (optional)" hint="Not shown to customers in the new design"><Input value={cat.icon} onChange={(e) => setCat({ ...cat, icon: e.target.value })} /></Field>
          <Button className="w-full" onClick={addCat} disabled={cat.name.length < 2}>Add</Button>
        </div>
      </Modal>
    </div>
  );
}
