"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Mail, MapPin, Plus, Search } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge, Button, Field, Input, Modal, PageHeader, Select, Spinner, Table, Td, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { can, useAuth } from "@/lib/auth";
import { dateTime, inr, pretty } from "@/lib/format";
import type { Order, OrderStatus, Product, Warehouse } from "@/lib/types";

const NEXT: Partial<Record<OrderStatus, OrderStatus[]>> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PACKED", "CANCELLED"],
  PACKED: ["CANCELLED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "CANCELLED"],
};

export default function AdminOrders() {
  const { user } = useAuth();
  const toast = useToast();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [q, setQ] = useState("");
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
    const p = new URLSearchParams(window.location.search).get("paymentStatus");
    if (p) setPaymentStatus(p);
    api<Warehouse[]>("/warehouses").then(setWarehouses).catch(() => {});
  }, []);

  const load = useCallback(() => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (paymentStatus) params.set("paymentStatus", paymentStatus);
    if (q) params.set("q", q);
    if (warehouseId) params.set("warehouseId", warehouseId);
    api<Order[]>(`/orders?${params}`).then(setOrders).catch((e) => toast(e.message, "error"));
  }, [status, paymentStatus, q, warehouseId, toast]);
  useEffect(() => { load(); }, [status, paymentStatus, warehouseId]); // eslint-disable-line react-hooks/exhaustive-deps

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
    const note = approve ? undefined : prompt("Reason for rejecting this payment?") || undefined;
    act(async () => {
      const r = await api<Order>(`/orders/${o.id}/verify-payment`, { body: { approve, note } });
      if (approve && r.invoice && !r.invoice.sent) toast(`Payment verified, but the invoice email was not sent: ${r.invoice.reason ?? "unknown error"}`, "error");
    }, approve ? "Payment verified · invoice emailed" : "Payment rejected");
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
      <PageHeader title="Orders & Payments" sub="Verify UPI payments, pack, dispatch and track every order" />
      <div className="mb-4 flex flex-wrap gap-2">
        <form onSubmit={(e) => { e.preventDefault(); load(); }} className="relative min-w-56 flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order no, name or phone" className="pl-9" />
        </form>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-auto" aria-label="Status">
          <option value="">All statuses</option>
          {["PENDING", "CONFIRMED", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "RETURNED"].map((s) => <option key={s} value={s}>{pretty(s)}</option>)}
        </Select>
        <Select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="w-auto" aria-label="Payment">
          <option value="">All payments</option>
          {["PENDING", "SUBMITTED", "PAID", "FAILED", "REFUNDED"].map((s) => <option key={s} value={s}>{s === "SUBMITTED" ? "To verify" : pretty(s)}</option>)}
        </Select>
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
                  {o.invoiceNo && <p className="mt-1 text-xs text-gray-500">{o.invoiceNo}{o.invoiceSentAt ? " · emailed" : " · not emailed"}</p>}
                  {canVerify && o.paymentStatus === "PAID" && (
                    <button onClick={() => sendInvoice(o)} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 underline"><Mail className="h-3 w-3" /> {o.invoiceSentAt ? "Resend invoice" : "Send invoice"}</button>
                  )}
                  {canVerify && o.paymentStatus === "SUBMITTED" && (
                    <div className="mt-1 flex gap-1">
                      <Button size="sm" onClick={() => verify(o, true)}>Verify</Button>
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
                          {s === "CANCELLED" ? "Cancel" : pretty(s)}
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
