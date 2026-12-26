"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Mail, MapPin, Plus } from "lucide-react";
import { ProofImage } from "@/components/ProofImage";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge, Button, Field, Input, Modal, Pagination, SearchBox, PageHeader, Select, Spinner, Table, Td, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { can, useAuth } from "@/lib/auth";
import { dateTime, inr, pretty } from "@/lib/format";
import type { Order, OrderStatus, Product, Warehouse } from "@/lib/types";
import { useDebounced, usePaged } from "@/lib/paging";

const NEXT: Partial<Record<OrderStatus, OrderStatus[]>> = {
  PAYMENT_REVIEW: ["CANCELLED"],
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PACKED", "CANCELLED"],
  PACKED: ["CANCELLED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "CANCELLED"],
};

export default function AdminOrders() {
  const { user } = useAuth();
  const toast = useToast();
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [q, setQ] = useState("");
  const [view, setView] = useState<"orders" | "requests">("orders");
  const [partners, setPartners] = useState<{ id: string; name: string; deliveryZones?: { id: string; name: string }[] }[] | null>(null);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [warehouseId, setWarehouseId] = useState("");
  const [assign, setAssign] = useState<Order | null>(null);
  const [partnerId, setPartnerId] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [addTo, setAddTo] = useState<Order | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [add, setAdd] = useState({ productId: "", qty: 1, note: "" });
  const canManage = can(user?.role, "WAREHOUSE_MANAGER", "ACCOUNTS_MANAGER");
  const canVerify = can(user?.role, "ACCOUNTS_MANAGER");
  const canDispatch = can(user?.role, "WAREHOUSE_MANAGER");
  const isAdmin = user?.role === "SUPER_ADMIN";

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const p = sp.get("paymentStatus");
    if (p) setPaymentStatus(p);
    if (sp.get("view") === "requests") setView("requests");
    api<Warehouse[]>("/warehouses").then(setWarehouses).catch(() => {});
  }, []);

  // Server-side paging: search + filters run on ALL orders, then one page is returned
  const dq = useDebounced(q);
  // "requests" = customers who paid and sent UTR + screenshot; they become orders only when approved
  const [proofOf, setProofOf] = useState<Order | null>(null);
  const paged = usePaged<Order>("/orders", view === "requests" ? { status: "PAYMENT_REVIEW", q: dq.trim(), warehouseId } : { status, paymentStatus, q: dq.trim(), warehouseId });
  const waiting = usePaged<Order>("/orders", { status: "PAYMENT_REVIEW", paymentStatus: "SUBMITTED" }, { pageSize: 5 });
  const orders = paged.items;
  const load = paged.reload;

  /** Only partners linked to the order's delivery zone are offered */
  const openDispatch = (o: Order) => {
    setAssign(o);
    setPartners(null);
    setPartnerId("");
    api<NonNullable<typeof partners>>(`/deliveries/partners?orderId=${o.id}`)
      .then((p) => { setPartners(p); setPartnerId(p[0]?.id ?? ""); })
      .catch((e) => { setPartners([]); toast(e.message, "error"); });
  };

  const act = async (fn: () => Promise<unknown>, msg: string) => {
    try {
      await fn();
      toast(msg);
      load();
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  const verify = (o: Order, approve: boolean) => {
    const note = approve ? undefined : prompt("Reason for rejecting this payment? The customer sees this and can send the proof again.") || undefined;
    if (!approve && note === undefined) return;
    setProofOf(null);
    act(async () => {
      const r = await api<Order>(`/orders/${o.id}/verify-payment`, { body: { approve, note } });
      if (approve && r.invoice && !r.invoice.sent) toast(`Payment verified, but the invoice email was not sent: ${r.invoice.reason ?? "unknown error"}`, "error");
      waiting.reload();
    }, approve ? (o.status === "PAYMENT_REVIEW" ? "Payment approved · order created · invoice emailed" : "Payment verified · invoice emailed") : "Payment rejected");
  };
  const sendInvoice = (o: Order) =>
    act(async () => {
      const r = await api<{ sent: boolean; to?: string; reason?: string }>(`/orders/${o.id}/invoice`, { body: {} });
      if (!r.sent) throw new Error(r.reason || "Invoice email failed");
    }, `Invoice emailed to ${o.user?.email ?? "customer"}`);
  const openAdd = (o: Order) => {
    setAddTo(o);
    setAdd({ productId: "", qty: 1, note: "" });
    if (!products.length) api<Product[]>("/products?all=1").then((p) => setProducts(p.filter((x) => x.isActive && x.stock > 0))).catch((e) => toast(e.message, "error"));
  };
  const doAdd = () =>
    act(async () => {
      await api(`/orders/${addTo!.id}/items`, { body: { productId: add.productId, qty: Number(add.qty), note: add.note || undefined } });
      setAddTo(null);
    }, "Item added – total updated");
  const setOrderStatus = (o: Order, s: OrderStatus) => {
    if (s === "CANCELLED" && !confirm(`Cancel order ${o.orderNo}? Stock will be returned and commissions reversed.`)) return;
    if (s === "DELIVERED" && !confirm(`Confirm ${o.orderNo} was delivered?${o.paymentMethod === "COD" ? ` Cash ${inr(o.total)} will be recorded as collected.` : ""} Commissions and shopping credits are released now.`)) return;
    act(() => api(`/orders/${o.id}/status`, { method: "PATCH", body: { status: s } }), `Order ${pretty(s)}`);
  };
  const doAssign = () =>
    act(async () => {
      await api(`/deliveries/order/${assign!.id}/assign`, { body: { partnerId, scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined } });
      setAssign(null);
    }, "Delivery assigned");

  return (
    <div>
      <PageHeader title="Orders & Payments" sub="Approve UPI payments (UTR + screenshot) to create orders, then pack, dispatch and track them" />
      <div className="mb-4 flex flex-wrap gap-2" role="tablist">
        {([["orders", "Orders"], ["requests", `Payment requests${waiting.total ? ` (${waiting.total} to check)` : ""}`]] as const).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={view === k} onClick={() => setView(k)}
            className={`rounded-lg border px-4 py-1.5 text-sm font-medium ${view === k ? "border-brand-800 bg-brand-800 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"}`}>{label}</button>
        ))}
      </div>
      {view === "requests" && (
        <p className="mb-4 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-900">
          These customers have paid and sent their UTR and screenshot. Check the amount and UTR against the bank statement, then <b>Approve</b> to create the order (invoice is emailed) or <b>Reject</b> with a reason (the customer can send the proof again).
        </p>
      )}
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchBox value={q} onChange={setQ} placeholder="Order no, customer, phone, email, UTR or invoice no" />
        {view === "orders" && <>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-auto" aria-label="Status">
          <option value="">All statuses</option>
          {["PENDING", "CONFIRMED", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "RETURNED"].map((s) => <option key={s} value={s}>{pretty(s)}</option>)}
        </Select>
        <Select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="w-auto" aria-label="Payment">
          <option value="">All payments</option>
          {["PENDING", "SUBMITTED", "PAID", "FAILED", "REFUNDED"].map((s) => <option key={s} value={s}>{s === "SUBMITTED" ? "To verify" : pretty(s)}</option>)}
        </Select>
        </>}
        {warehouses.length > 0 && (
          <Select value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} className="w-auto" aria-label="Warehouse">
            <option value="">All warehouses</option>
            {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name} ({w.code})</option>)}
            <option value="none">No warehouse</option>
          </Select>
        )}
      </div>
      {!orders ? <Spinner /> : (
        <Table head={["Order", "Customer", "Amount", "Payment", "Status", "Actions"]} empty={!orders.length}>
          {orders.map((o) => {
            const pay = o.payments?.[0];
            const upiUnpaid = o.paymentMethod === "UPI" && o.paymentStatus !== "PAID";
            return (
              <tr key={o.id}>
                <Td>
                  <Link href={`/orders/${o.id}`} className="font-mono font-semibold text-brand-700 underline">{o.orderNo}</Link>
                  <p className="text-xs text-gray-500">{dateTime(o.createdAt)}{o.type === "GROUP" ? " · Group" : ""}</p>
                  {o.warehouse && <p className="mt-1"><Badge color="gray">{o.warehouse.code}</Badge></p>}
                </Td>
                <Td>
                  {o.customerName}<p className="text-xs text-gray-500">{o.phone}{o.village ? ` · ${o.village.name}` : ""}</p>
                  <p className="text-xs text-gray-600">
                    {o.deliveryMethod === "SHOP_PICKUP" ? "Shop pickup" : o.deliveryMethod === "COLLECTION" ? "Collection point" : "Doorstep"}
                    {o.pickupPoint ? `: ${o.pickupPoint.name}` : o.zone ? ` · ${o.zone.name}` : ""}
                  </p>
                  {o.latitude != null && o.longitude != null && (
                    <a href={`https://www.google.com/maps?q=${o.latitude},${o.longitude}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-brand-700 underline">
                      <MapPin className="h-3 w-3" /> Map location
                    </a>
                  )}
                </Td>
                <Td className="font-bold">{inr(o.total)}<p className="text-xs font-normal text-gray-500">{o.items.length} items</p></Td>
                <Td>
                  <span className="text-xs font-semibold">{o.paymentMethod}</span> <StatusBadge status={o.paymentStatus} payment />
                  {pay?.utr && <p className="mt-1 font-mono text-xs">UTR {pay.utr}</p>}
                  {pay?.note && o.paymentStatus === "SUBMITTED" && <p className="mt-1 text-xs font-medium text-red-700">{pay.note}</p>}
                  {canVerify && (pay?._count?.proofs ?? 0) > 0 && (
                    <button onClick={() => setProofOf(o)} className="mt-1 block text-xs font-semibold text-brand-700 underline">View screenshot</button>
                  )}
                  {o.invoiceNo && <p className="mt-1 text-xs text-gray-500">{o.invoiceNo}{o.invoiceSentAt ? " · emailed" : " · not emailed"}</p>}
                  {canVerify && o.paymentStatus === "PAID" && (
                    <button onClick={() => sendInvoice(o)} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 underline"><Mail className="h-3 w-3" /> {o.invoiceSentAt ? "Resend invoice" : "Send invoice"}</button>
                  )}
                  {canVerify && o.paymentStatus === "SUBMITTED" && (
                    <div className="mt-1 flex gap-1">
                      <Button size="sm" onClick={() => verify(o, true)}>{o.status === "PAYMENT_REVIEW" ? "Approve" : "Verify"}</Button>
                      <Button size="sm" variant="outline" onClick={() => verify(o, false)}>Reject</Button>
                    </div>
                  )}
                </Td>
                <Td>
                  <StatusBadge status={o.status} />
                  {o.delivery?.partner && <p className="mt-1 text-xs text-gray-500">Partner: {o.delivery.partner.name}</p>}
                  {o.status === "OUT_FOR_DELIVERY" && o.delivery?.reportedAt && <p className="mt-1 text-xs font-semibold text-[#9a5a22]">Partner reported hand-over{isAdmin ? " – confirm Delivered" : " – admin to confirm"}</p>}
                </Td>
                <Td>
                  {canManage && (
                    <div className="flex flex-wrap gap-1">
                      {(NEXT[o.status] ?? []).filter((s) => s !== "DELIVERED" || isAdmin).map((s) => (
                        <Button key={s} size="sm" variant={s === "CANCELLED" ? "ghost" : "secondary"} disabled={s !== "CANCELLED" && s !== "CONFIRMED" && upiUnpaid}
                          onClick={() => setOrderStatus(o, s)} title={upiUnpaid && s !== "CANCELLED" ? "Verify payment first" : undefined}>
                          {s === "CANCELLED" ? (o.status === "PAYMENT_REVIEW" ? "Close request" : "Cancel") : pretty(s)}
                        </Button>
                      ))}
                      {["PENDING", "CONFIRMED"].includes(o.status) && ["PENDING", "FAILED"].includes(o.paymentStatus) && (
                        <Button size="sm" variant="outline" onClick={() => openAdd(o)}><Plus className="h-3.5 w-3.5" /> Add item</Button>
                      )}
                      {canDispatch && ["CONFIRMED", "PACKED"].includes(o.status) && (
                        <Button size="sm" variant="sun" disabled={upiUnpaid} onClick={() => openDispatch(o)}>Dispatch</Button>
                      )}
                    </div>
                  )}
                </Td>
              </tr>
            );
          })}
        </Table>
      )}
      <Pagination page={paged.page} pages={paged.pages} total={paged.total} pageSize={paged.pageSize} onPage={paged.setPage} onPageSize={paged.setPageSize} loading={paged.loading} />

      <Modal open={!!proofOf} onClose={() => setProofOf(null)} title={`Payment proof · ${proofOf?.orderNo ?? ""}`} wide>
        {proofOf && (
          <div className="grid gap-4 md:grid-cols-[1fr_240px]">
            <ProofImage orderId={proofOf.id} />
            <div className="space-y-2 text-sm">
              <p><span className="text-gray-500">Amount due</span><br /><b className="text-lg">{inr(proofOf.total)}</b></p>
              <p><span className="text-gray-500">UTR</span><br /><b className="font-mono">{proofOf.payments?.[0]?.utr ?? "—"}</b></p>
              <p><span className="text-gray-500">UPI note should be</span><br /><b className="font-mono">{proofOf.orderNo}</b></p>
              <p><span className="text-gray-500">Customer</span><br />{proofOf.customerName} · {proofOf.phone}</p>
              {proofOf.payments?.[0]?.note && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{proofOf.payments[0].note}</p>}
              {canVerify && proofOf.paymentStatus === "SUBMITTED" && (
                <div className="flex gap-2 pt-2">
                  <Button className="flex-1" onClick={() => verify(proofOf, true)}>{proofOf.status === "PAYMENT_REVIEW" ? "Approve" : "Verify"}</Button>
                  <Button className="flex-1" variant="outline" onClick={() => verify(proofOf, false)}>Reject</Button>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!addTo} onClose={() => setAddTo(null)} title={`Add item to ${addTo?.orderNo}`}>
        <div className="space-y-3">
          <p className="text-sm text-gray-600">Use this when the customer asks for something extra before paying. Stock, total and the UPI amount update automatically.</p>
          <Field label="Product">
            <Select value={add.productId} onChange={(e) => setAdd({ ...add, productId: e.target.value })}>
              <option value="">Choose a product…</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.unit}) – {inr(p.price)} · {p.stock} in stock</option>)}
            </Select>
          </Field>
          <div className="grid grid-cols-[100px_1fr] gap-3">
            <Field label="Qty"><Input type="number" min={1} max={100} value={add.qty} onChange={(e) => setAdd({ ...add, qty: Number(e.target.value) })} /></Field>
            <Field label="Note (optional)"><Input value={add.note} onChange={(e) => setAdd({ ...add, note: e.target.value })} placeholder="Customer called for more" maxLength={200} /></Field>
          </div>
          <Button className="w-full" onClick={doAdd} disabled={!add.productId || add.qty < 1}>Add to order</Button>
        </div>
      </Modal>

      <Modal open={!!assign} onClose={() => setAssign(null)} title={`Dispatch ${assign?.orderNo}`}>
        {!partners ? <Spinner /> : partners.length === 0 ? (
          <p className="text-sm text-gray-600">
            {assign?.zone
              ? <>No delivery partner is linked to zone <b>{assign.zone.name}</b>. Go to <Link href="/admin/users?role=DELIVERY_PARTNER" className="text-brand-700 underline">Members</Link>, open a delivery partner and tick this zone.</>
              : <>No delivery partners yet. Go to <Link href="/admin/users" className="text-brand-700 underline">Members</Link> and set a user&apos;s role to Delivery Partner.</>}
          </p>
        ) : (
          <div className="space-y-3">
            {assign?.zone && <p className="text-xs text-gray-600">Showing partners for zone <b>{assign.zone.name}</b>.</p>}
            <Field label="Delivery partner">
              <Select value={partnerId} onChange={(e) => setPartnerId(e.target.value)}>{partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
            </Field>
            <Field label="Scheduled time (optional)"><Input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} /></Field>
            <Button className="w-full" onClick={doAssign} disabled={!partnerId}>Assign & mark out for delivery</Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
