"use client";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Plus, ScanBarcode, Trash2 } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge, Button, Card, cx, Field, Input, Modal, PageHeader, Pagination, SearchBox, Select, Table, Td, useToast } from "@/components/ui";
import { useClientPage, useDebounced, usePaged } from "@/lib/paging";
import { api } from "@/lib/api";
import { date, dateTime, inr, pretty } from "@/lib/format";
import type { Product } from "@/lib/types";

type Tab = "stock" | "alerts" | "po" | "suppliers" | "batches" | "movements";
interface Supplier { id: string; name: string; phone?: string; email?: string; address?: string; gstin?: string; _count?: { purchaseOrders: number } }

export default function Inventory() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("stock");
  const [stock, setStock] = useState<(Product & { category: { name: string } })[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [alerts, setAlerts] = useState<{ lowStock: Product[]; expiring: { id: string; batchNo: string; qtyRemaining: number; expiryDate: string; product: { name: string; unit: string } }[] }>({ lowStock: [], expiring: [] });
  const [q, setQ] = useState("");
  const dq = useDebounced(q).trim();
  // Large, growing lists page on the server (search covers all rows)
  const posP = usePaged<{ id: string; poNumber: string; status: string; total: string; createdAt: string; supplier: { name: string }; items: { id: string; qty: number; unitCost: string; product: { name: string; unit: string } }[] }>("/inventory/purchase-orders", { q: dq }, { enabled: tab === "po" });
  const batchesP = usePaged<{ id: string; batchNo: string; qtyReceived: number; qtyRemaining: number; purchasePrice?: string; expiryDate?: string; receivedAt: string; product: { name: string; unit: string }; supplier?: { name: string } }>("/inventory/batches", { q: dq }, { enabled: tab === "batches" });
  const movesP = usePaged<{ id: string; type: string; qty: number; reason?: string; createdAt: string; product: { name: string; unit: string }; user?: { name: string } }>("/inventory/movements", { q: dq }, { enabled: tab === "movements", pageSize: 50 });
  const pos = posP.items ?? [];
  const batches = batchesP.items ?? [];
  const moves = movesP.items ?? [];

  const [scan, setScan] = useState("");
  const [moveFor, setMoveFor] = useState<Product | null>(null);
  const [move, setMove] = useState({ type: "IN", qty: "", reason: "", batchNo: "", expiryDate: "", purchasePrice: "", supplierId: "" });
  const [supOpen, setSupOpen] = useState(false);
  const [sup, setSup] = useState({ name: "", phone: "", email: "", address: "", gstin: "" });
  const [poOpen, setPoOpen] = useState(false);
  const [po, setPo] = useState<{ supplierId: string; notes: string; items: { productId: string; qty: string; unitCost: string; batchNo: string; expiryDate: string }[] }>({ supplierId: "", notes: "", items: [] });
  const scanRef = useRef<HTMLInputElement>(null);
  const [soon] = useState(() => Date.now() + 30 * 864e5);

  const loaders: Record<Tab, () => void> = {
    stock: () => api<typeof stock>("/inventory/stock").then(setStock),
    alerts: () => api<typeof alerts>("/inventory/alerts").then(setAlerts),
    po: () => posP.reload(),
    suppliers: () => api<Supplier[]>("/inventory/suppliers").then(setSuppliers),
    batches: () => batchesP.reload(),
    movements: () => movesP.reload(),
  };
  // Small, fully-loaded lists page in the browser; search filters the whole list first
  const ql = dq.toLowerCase();
  const stockPage = useClientPage(stock.filter((p) => !ql || [p.name, p.nameTe, p.sku, p.barcode, p.category?.name].some((v) => v?.toLowerCase().includes(ql))));
  const supPage = useClientPage(suppliers.filter((x) => !ql || [x.name, x.phone, x.email, x.gstin, x.address].some((v) => v?.toLowerCase().includes(ql))));
  const searchHint: Partial<Record<Tab, string>> = {
    stock: "Product, Telugu name, SKU, barcode or category", po: "PO number, supplier or product", suppliers: "Name, phone, email, GSTIN or address",
    batches: "Product, batch number or supplier", movements: "Product, reason, reference or person",
  };
  useEffect(() => { loaders[tab](); }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { loaders.stock(); loaders.suppliers(); loaders.alerts(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** USB/Bluetooth barcode scanners type the code + Enter → open stock dialog for that product */
  const onScan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const p = await api<Product>(`/products/barcode/${encodeURIComponent(scan.trim())}`);
      setMoveFor(p);
      setMove({ ...move, type: "IN", qty: "" });
    } catch (err) {
      toast((err as Error).message, "error");
    }
    setScan("");
  };

  const saveMove = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api("/inventory/stock", {
        body: {
          productId: moveFor!.id, type: move.type, qty: Number(move.qty), reason: move.reason || undefined, batchNo: move.batchNo || undefined,
          expiryDate: move.expiryDate ? new Date(move.expiryDate).toISOString() : undefined, purchasePrice: move.purchasePrice ? Number(move.purchasePrice) : undefined,
          supplierId: move.supplierId || undefined,
        },
      });
      toast("Stock updated");
      setMoveFor(null);
      loaders.stock();
      loaders.alerts();
      scanRef.current?.focus();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const saveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api("/inventory/suppliers", { body: Object.fromEntries(Object.entries(sup).filter(([, v]) => v)) });
      toast("Supplier added");
      setSupOpen(false);
      setSup({ name: "", phone: "", email: "", address: "", gstin: "" });
      loaders.suppliers();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const savePO = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api("/inventory/purchase-orders", {
        body: {
          supplierId: po.supplierId, notes: po.notes || undefined,
          items: po.items.map((i) => ({ productId: i.productId, qty: Number(i.qty), unitCost: Number(i.unitCost), batchNo: i.batchNo || undefined, expiryDate: i.expiryDate ? new Date(i.expiryDate).toISOString() : undefined })),
        },
      });
      toast("Purchase order created");
      setPoOpen(false);
      loaders.po();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const poAction = async (id: string, action: "receive" | "cancel") => {
    if (!confirm(action === "receive" ? "Mark goods received? Stock will be added." : "Cancel this purchase order?")) return;
    try {
      await api(`/inventory/purchase-orders/${id}/${action}`, { method: "POST" });
      toast(action === "receive" ? "Goods received – stock updated" : "Cancelled");
      loaders.po();
      loaders.stock();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const tabs: [Tab, string][] = [["stock", "Stock"], ["alerts", `Alerts (${alerts.lowStock.length + alerts.expiring.length})`], ["po", "Purchase orders"], ["suppliers", "Suppliers"], ["batches", "Batches & expiry"], ["movements", "Stock history"]];

  return (
    <div>
      <PageHeader title="Warehouse" sub="Stock in/out, purchase orders, suppliers, batches & expiry" />
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map(([k, l]) => (
          <button key={k} onClick={() => { setTab(k); setQ(""); }} className={cx("rounded-lg border px-4 py-1.5 text-sm font-medium", tab === k ? "border-brand-800 bg-brand-800 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-gray-300")}>{l}</button>
        ))}
      </div>

      {tab !== "alerts" && <div className="mb-3 flex"><SearchBox value={q} onChange={setQ} placeholder={searchHint[tab]} /></div>}

      {tab === "stock" && (
        <>
          <Card className="mb-4">
            <form onSubmit={onScan} className="flex items-center gap-2">
              <ScanBarcode className="h-6 w-6 text-brand-600" />
              <Input ref={scanRef} value={scan} onChange={(e) => setScan(e.target.value)} placeholder="Scan barcode or type SKU, then press Enter" aria-label="Barcode" autoFocus />
              <Button disabled={!scan}>Find</Button>
            </form>
          </Card>
          <Table head={["Product", "Category", "Stock", "Purchase", "Selling", "Stock value", ""]} empty={!stockPage.items.length}>
            {stockPage.items.map((p) => (
              <tr key={p.id}>
                <Td><p className="font-medium">{p.name} <span className="text-gray-500">({p.unit})</span></p><p className="text-xs text-gray-500">{p.sku}{p.barcode ? ` · ${p.barcode}` : ""}</p></Td>
                <Td>{p.category.name}</Td>
                <Td>{p.stock <= p.lowStockThreshold ? <Badge color="red">{p.stock} low</Badge> : <b>{p.stock}</b>}</Td>
                <Td>{p.purchasePrice ? inr(p.purchasePrice) : "—"}</Td><Td>{inr(p.price)}</Td>
                <Td>{inr(p.stock * Number(p.purchasePrice ?? p.price))}</Td>
                <Td><Button size="sm" variant="secondary" onClick={() => { setMoveFor(p); setMove({ ...move, qty: "" }); }}>Stock in/out</Button></Td>
              </tr>
            ))}
          </Table>
          <Pagination page={stockPage.page} pages={stockPage.pages} total={stockPage.total} pageSize={stockPage.pageSize} onPage={stockPage.setPage} onPageSize={stockPage.setPageSize} />
        </>
      )}

      {tab === "alerts" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <h3 className="mb-2 flex items-center gap-2 font-semibold"><AlertTriangle className="h-5 w-5 text-red-500" /> Low stock</h3>
            {alerts.lowStock.length === 0 ? <p className="text-sm text-gray-500">All items are well stocked.</p> : (
              <ul className="divide-y text-sm">{alerts.lowStock.map((p) => <li key={p.id} className="flex justify-between py-2"><span>{p.name} ({p.unit})</span><Badge color="red">{p.stock} left (min {p.lowStockThreshold})</Badge></li>)}</ul>
            )}
          </Card>
          <Card>
            <h3 className="mb-2 flex items-center gap-2 font-semibold"><AlertTriangle className="h-5 w-5 text-yellow-500" /> Expiring within 30 days</h3>
            {alerts.expiring.length === 0 ? <p className="text-sm text-gray-500">No batches expiring soon.</p> : (
              <ul className="divide-y text-sm">{alerts.expiring.map((b) => <li key={b.id} className="flex justify-between py-2"><span>{b.product.name} · batch {b.batchNo} · {b.qtyRemaining} pcs</span><Badge color={new Date(b.expiryDate) < new Date() ? "red" : "yellow"}>{date(b.expiryDate)}</Badge></li>)}</ul>
            )}
          </Card>
        </div>
      )}

      {tab === "po" && (
        <>
          <Button className="mb-3" onClick={() => { setPo({ supplierId: suppliers[0]?.id ?? "", notes: "", items: [{ productId: stock[0]?.id ?? "", qty: "", unitCost: "", batchNo: "", expiryDate: "" }] }); setPoOpen(true); }} disabled={!suppliers.length}>
            <Plus className="h-4 w-4" /> New purchase order
          </Button>
          {!suppliers.length && <p className="mb-3 text-sm text-gray-500">Add a supplier first.</p>}
          <Table head={["PO", "Supplier", "Items", "Total", "Status", ""]} empty={!pos.length}>
            {pos.map((p) => (
              <tr key={p.id}>
                <Td className="font-mono text-xs">{p.poNumber}<p className="font-sans text-gray-500">{date(p.createdAt)}</p></Td><Td>{p.supplier.name}</Td>
                <Td className="text-xs">{p.items.map((i) => `${i.product.name} ×${i.qty}`).join(", ")}</Td>
                <Td className="font-semibold">{inr(p.total)}</Td><Td><StatusBadge status={p.status} /></Td>
                <Td>{p.status === "ORDERED" && <div className="flex gap-1"><Button size="sm" onClick={() => poAction(p.id, "receive")}>Receive</Button><Button size="sm" variant="ghost" onClick={() => poAction(p.id, "cancel")}>Cancel</Button></div>}</Td>
              </tr>
            ))}
          </Table>
          <Pagination page={posP.page} pages={posP.pages} total={posP.total} pageSize={posP.pageSize} onPage={posP.setPage} onPageSize={posP.setPageSize} loading={posP.loading} />
        </>
      )}

      {tab === "suppliers" && (
        <>
          <Button className="mb-3" onClick={() => setSupOpen(true)}><Plus className="h-4 w-4" /> Add supplier</Button>
          <Table head={["Name", "Phone", "Email", "GSTIN", "Address", "POs"]} empty={!supPage.items.length}>
            {supPage.items.map((s) => <tr key={s.id}><Td className="font-medium">{s.name}</Td><Td>{s.phone ?? "—"}</Td><Td>{s.email ?? "—"}</Td><Td>{s.gstin ?? "—"}</Td><Td>{s.address ?? "—"}</Td><Td>{s._count?.purchaseOrders}</Td></tr>)}
          </Table>
          <Pagination page={supPage.page} pages={supPage.pages} total={supPage.total} pageSize={supPage.pageSize} onPage={supPage.setPage} onPageSize={supPage.setPageSize} />
        </>
      )}

      {tab === "batches" && (
        <>
        <Table head={["Product", "Batch", "Received", "Remaining", "Cost", "Expiry", "Supplier"]} empty={!batches.length}>
          {batches.map((b) => (
            <tr key={b.id}><Td>{b.product.name} ({b.product.unit})</Td><Td className="font-mono text-xs">{b.batchNo}</Td><Td>{b.qtyReceived} · {date(b.receivedAt)}</Td><Td>{b.qtyRemaining}</Td>
              <Td>{b.purchasePrice ? inr(b.purchasePrice) : "—"}</Td><Td>{b.expiryDate ? <Badge color={new Date(b.expiryDate).getTime() < soon ? "red" : "gray"}>{date(b.expiryDate)}</Badge> : "—"}</Td><Td>{b.supplier?.name ?? "—"}</Td></tr>
          ))}
        </Table>
        <Pagination page={batchesP.page} pages={batchesP.pages} total={batchesP.total} pageSize={batchesP.pageSize} onPage={batchesP.setPage} onPageSize={batchesP.setPageSize} loading={batchesP.loading} />
        </>
      )}

      {tab === "movements" && (
        <>
        <Table head={["When", "Product", "Type", "Qty", "Reason", "By"]} empty={!moves.length}>
          {moves.map((m) => (
            <tr key={m.id}><Td>{dateTime(m.createdAt)}</Td><Td>{m.product.name}</Td><Td><Badge color={m.type === "OUT" ? "red" : m.type === "IN" ? "green" : "blue"}>{pretty(m.type)}</Badge></Td><Td>{m.qty}</Td><Td>{m.reason ?? "—"}</Td><Td>{m.user?.name ?? "—"}</Td></tr>
          ))}
        </Table>
        <Pagination page={movesP.page} pages={movesP.pages} total={movesP.total} pageSize={movesP.pageSize} onPage={movesP.setPage} onPageSize={movesP.setPageSize} loading={movesP.loading} />
        </>
      )}

      <Modal open={!!moveFor} onClose={() => setMoveFor(null)} title={`Stock – ${moveFor?.name ?? ""} (${moveFor?.unit ?? ""})`}>
        <form onSubmit={saveMove} className="grid gap-3 sm:grid-cols-2">
          <p className="text-sm sm:col-span-2">Current stock: <b>{moveFor?.stock}</b></p>
          <Field label="Type">
            <Select value={move.type} onChange={(e) => setMove({ ...move, type: e.target.value })}>
              <option value="IN">Stock in</option><option value="OUT">Stock out (damage / counter sale)</option><option value="ADJUST">Set exact count (stock audit)</option>
            </Select>
          </Field>
          <Field label={move.type === "ADJUST" ? "Actual count" : "Quantity"}><Input type="number" min={move.type === "ADJUST" ? 0 : 1} value={move.qty} onChange={(e) => setMove({ ...move, qty: e.target.value })} required autoFocus /></Field>
          {move.type === "IN" && (
            <>
              <Field label="Batch no"><Input value={move.batchNo} onChange={(e) => setMove({ ...move, batchNo: e.target.value })} /></Field>
              <Field label="Expiry date"><Input type="date" value={move.expiryDate} onChange={(e) => setMove({ ...move, expiryDate: e.target.value })} /></Field>
              <Field label="Purchase price (₹)"><Input type="number" step="0.01" value={move.purchasePrice} onChange={(e) => setMove({ ...move, purchasePrice: e.target.value })} /></Field>
              <Field label="Supplier"><Select value={move.supplierId} onChange={(e) => setMove({ ...move, supplierId: e.target.value })}><option value="">—</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
            </>
          )}
          <div className="sm:col-span-2"><Field label="Reason / note"><Input value={move.reason} onChange={(e) => setMove({ ...move, reason: e.target.value })} /></Field></div>
          <Button type="submit" className="sm:col-span-2">Save</Button>
        </form>
      </Modal>

      <Modal open={supOpen} onClose={() => setSupOpen(false)} title="Add supplier">
        <form onSubmit={saveSupplier} className="space-y-3">
          {(["name", "phone", "email", "gstin", "address"] as const).map((k) => (
            <Field key={k} label={k === "gstin" ? "GSTIN" : pretty(k)}><Input value={sup[k]} onChange={(e) => setSup({ ...sup, [k]: e.target.value })} required={k === "name"} type={k === "email" ? "email" : "text"} /></Field>
          ))}
          <Button type="submit" className="w-full">Save</Button>
        </form>
      </Modal>

      <Modal open={poOpen} onClose={() => setPoOpen(false)} title="New purchase order" wide>
        <form onSubmit={savePO} className="space-y-3">
          <Field label="Supplier"><Select value={po.supplierId} onChange={(e) => setPo({ ...po, supplierId: e.target.value })}>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
          {po.items.map((it, i) => {
            const upd = (k: keyof typeof it, v: string) => setPo({ ...po, items: po.items.map((x, j) => (j === i ? { ...x, [k]: v } : x)) });
            return (
              <div key={i} className="grid grid-cols-2 items-end gap-2 rounded-xl bg-gray-50 p-2 sm:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]">
                <Field label="Product"><Select value={it.productId} onChange={(e) => upd("productId", e.target.value)}>{stock.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.unit})</option>)}</Select></Field>
                <Field label="Qty"><Input type="number" min={1} value={it.qty} onChange={(e) => upd("qty", e.target.value)} required /></Field>
                <Field label="Unit cost"><Input type="number" step="0.01" min={0} value={it.unitCost} onChange={(e) => upd("unitCost", e.target.value)} required /></Field>
                <Field label="Batch"><Input value={it.batchNo} onChange={(e) => upd("batchNo", e.target.value)} /></Field>
                <Field label="Expiry"><Input type="date" value={it.expiryDate} onChange={(e) => upd("expiryDate", e.target.value)} /></Field>
                <Button type="button" variant="ghost" onClick={() => setPo({ ...po, items: po.items.filter((_, j) => j !== i) })} aria-label="Remove line"><Trash2 className="h-4 w-4" /></Button>
              </div>
            );
          })}
          <Button type="button" variant="outline" onClick={() => setPo({ ...po, items: [...po.items, { productId: stock[0]?.id ?? "", qty: "", unitCost: "", batchNo: "", expiryDate: "" }] })}><Plus className="h-4 w-4" /> Add line</Button>
          <p className="text-right font-bold">Total {inr(po.items.reduce((s, i) => s + Number(i.qty || 0) * Number(i.unitCost || 0), 0))}</p>
          <Button type="submit" className="w-full" disabled={!po.items.length}>Create purchase order</Button>
        </form>
      </Modal>
    </div>
  );
}
