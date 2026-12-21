"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { Button, Field, Input, Modal, PageHeader, Select, Spinner, Table, Td, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { can, useAuth } from "@/lib/auth";
import { dateTime, inr, pretty } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";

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
  const [partners, setPartners] = useState<{ id: string; name: string }[]>([]);
  const [assign, setAssign] = useState<Order | null>(null);
  const [partnerId, setPartnerId] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const canManage = can(user?.role, "WAREHOUSE_MANAGER", "ACCOUNTS_MANAGER");
  const canVerify = can(user?.role, "ACCOUNTS_MANAGER");
  const canDispatch = can(user?.role, "WAREHOUSE_MANAGER");

  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("paymentStatus");
    if (p) setPaymentStatus(p);
    if (canDispatch) api<{ id: string; name: string }[]>("/deliveries/partners").then(setPartners).catch(() => {});
  }, [canDispatch]);

  const load = useCallback(() => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (paymentStatus) params.set("paymentStatus", paymentStatus);
    if (q) params.set("q", q);
    api<Order[]>(`/orders?${params}`).then(setOrders).catch((e) => toast(e.message, "error"));
  }, [status, paymentStatus, q, toast]);
  useEffect(() => { load(); }, [status, paymentStatus]); // eslint-disable-line react-hooks/exhaustive-deps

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
    act(() => api(`/orders/${o.id}/verify-payment`, { body: { approve, note } }), approve ? "Payment verified" : "Payment rejected");
  };
  const setOrderStatus = (o: Order, s: OrderStatus) => {
    if (s === "CANCELLED" && !confirm(`Cancel order ${o.orderNo}? Stock will be returned and commissions reversed.`)) return;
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
                </Td>
                <Td>{o.customerName}<p className="text-xs text-gray-500">{o.phone}{o.village ? ` · ${o.village.name}` : ""}</p></Td>
                <Td className="font-bold">{inr(o.total)}<p className="text-xs font-normal text-gray-500">{o.items.length} items</p></Td>
                <Td>
                  <span className="text-xs font-semibold">{o.paymentMethod}</span> <StatusBadge status={o.paymentStatus} payment />
                  {pay?.utr && <p className="mt-1 font-mono text-xs">UTR {pay.utr}</p>}
                  {canVerify && o.paymentStatus === "SUBMITTED" && (
                    <div className="mt-1 flex gap-1">
                      <Button size="sm" onClick={() => verify(o, true)}>Verify</Button>
                      <Button size="sm" variant="outline" onClick={() => verify(o, false)}>Reject</Button>
                    </div>
                  )}
                </Td>
                <Td><StatusBadge status={o.status} />{o.delivery?.partner && <p className="mt-1 text-xs text-gray-500">🚚 {o.delivery.partner.name}</p>}</Td>
                <Td>
                  {canManage && (
                    <div className="flex flex-wrap gap-1">
                      {(NEXT[o.status] ?? []).map((s) => (
                        <Button key={s} size="sm" variant={s === "CANCELLED" ? "ghost" : "secondary"} disabled={s !== "CANCELLED" && s !== "CONFIRMED" && upiUnpaid}
                          onClick={() => setOrderStatus(o, s)} title={upiUnpaid && s !== "CANCELLED" ? "Verify payment first" : undefined}>
                          {s === "CANCELLED" ? "Cancel" : pretty(s)}
                        </Button>
                      ))}
                      {canDispatch && ["CONFIRMED", "PACKED"].includes(o.status) && (
                        <Button size="sm" variant="sun" disabled={upiUnpaid} onClick={() => { setAssign(o); setPartnerId(partners[0]?.id ?? ""); }}>Dispatch</Button>
                      )}
                    </div>
                  )}
                </Td>
              </tr>
            );
          })}
        </Table>
      )}

      <Modal open={!!assign} onClose={() => setAssign(null)} title={`Dispatch ${assign?.orderNo}`}>
        {partners.length === 0 ? (
          <p className="text-sm text-gray-600">No delivery partners yet. Go to <Link href="/admin/users" className="text-brand-700 underline">Members</Link> and set a user&apos;s role to Delivery Partner.</p>
        ) : (
          <div className="space-y-3">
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
