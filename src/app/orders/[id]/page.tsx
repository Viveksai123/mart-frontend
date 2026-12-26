"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Printer } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { OrderTracker } from "@/components/OrderTracker";
import { RequireAuth } from "@/components/RequireAuth";
import { StatusBadge } from "@/components/StatusBadge";
import { ProofImage } from "@/components/ProofImage";
import { UpiPay } from "@/components/UpiPay";
import { Button, Card, Field, Modal, Spinner, Textarea, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { dateTime, inr, pretty } from "@/lib/format";
import type { Order } from "@/lib/types";

function OrderInner() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const toast = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [modal, setModal] = useState<"return" | "complaint" | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Order>(`/orders/${id}`).then(setOrder).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <p className="p-8 text-center text-red-600">{error}</p>;
  if (!order) return <Spinner />;
  const mine = order.userId === user?.id;
  const latestPayment = order.payments?.[0];
  const needsPay = order.paymentMethod === "UPI" && ["PENDING", "FAILED"].includes(order.paymentStatus) && order.status !== "CANCELLED";

  const cancel = async () => {
    if (!confirm("Cancel this order?")) return;
    try {
      setOrder(await api<Order>(`/orders/${id}/cancel`, { method: "POST" }));
      toast("Order cancelled");
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  const sendSupport = async () => {
    setBusy(true);
    try {
      if (modal === "return") await api("/returns", { body: { orderId: id, reason: text } });
      else await api("/complaints", { body: { orderId: id, subject: `Order ${order.orderNo}`, message: text } });
      toast(modal === "return" ? "Return requested" : "Complaint submitted. We will contact you soon.");
      setModal(null);
      setText("");
      setOrder(await api<Order>(`/orders/${id}`));
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-6">
      <div className="no-print flex items-center justify-between">
        <Link href="/orders" className="flex items-center gap-1 text-sm font-medium text-brand-700"><ArrowLeft className="h-4 w-4" /> All orders</Link>
        <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="h-4 w-4" /> Invoice</Button>
      </div>

      <Card className="no-print">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <h1 className="font-mono text-lg font-semibold">{order.orderNo}</h1>
          <StatusBadge status={order.status} />
          {order.paymentMethod === "UPI" && <StatusBadge status={order.paymentStatus} payment />}
          {order.groupOrder && <span className="text-xs text-gray-500">Group: {order.groupOrder.name}</span>}
        </div>
        <OrderTracker status={order.status} />
        {order.paymentStatus === "SUBMITTED" && (
          <div className="mt-4 rounded-xl bg-sun-100 px-4 py-3 text-sm">
            <p>Payment reference <b className="font-mono">{latestPayment?.utr}</b> and screenshot received. Our accounts team is checking it{order.status === "PAYMENT_REVIEW" ? " – your order is confirmed as soon as it is approved" : ""}.</p>
            {mine && (latestPayment?._count?.proofs ?? 0) > 0 && (
              <details className="mt-2"><summary className="cursor-pointer text-xs font-medium text-brand-700">View my screenshot</summary><div className="mt-2 max-w-xs"><ProofImage orderId={order.id} /></div></details>
            )}
          </div>
        )}
        {order.paymentStatus === "FAILED" && (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">We could not verify your payment{latestPayment?.note ? `: ${latestPayment.note}` : ""}. If you already paid, check the UTR and send it again with a clear screenshot below. Otherwise contact support.</p>
        )}
        {order.delivery?.partner && order.status === "OUT_FOR_DELIVERY" && (
          <p className="mt-4 text-sm">Delivery partner: <b>{order.delivery.partner.name}</b> {order.delivery.partner.phone && <a className="text-brand-700 underline" href={`tel:${order.delivery.partner.phone}`}>{order.delivery.partner.phone}</a>}</p>
        )}
      </Card>

      {needsPay && mine && (
        <div className="no-print">
          <UpiPay amount={order.total} reference={order.orderNo} submitLabel="Send payment proof again"
            onSubmit={async (p) => { setOrder(await api<Order>(`/orders/${order.id}/payment`, { body: p })); toast("Payment proof sent. We will check it shortly."); }} />
        </div>
      )}

      {/* Invoice (also used for printing) */}
      <Card>
        <div className="mb-4 hidden items-center gap-3 border-b pb-4 print:flex">
          <LogoMark className="h-12 w-12" />
          <div>
            <p className="text-xl font-semibold text-brand-800">Mana Family Mart</p>
            <p className="text-xs">Every Family. Every Village. One Market.</p>
          </div>
          <div className="ml-auto text-right text-sm">
            <p className="font-bold">TAX INVOICE / BILL</p>
            <p className="font-mono">{order.orderNo}</p>
            {order.invoiceNo && <p className="font-mono text-xs">Invoice {order.invoiceNo}</p>}
            <p>{dateTime(order.createdAt)}</p>
          </div>
        </div>
        <div className="mb-4 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase text-gray-500">Deliver to</p>
            <p className="font-semibold">{order.customerName} · {order.phone}</p>
            <p className="text-gray-700">{order.addressLine}{order.village ? `, ${order.village.name}` : ""}{order.pincode ? ` – ${order.pincode}` : ""}</p>
            <p className="mt-1 text-gray-700">
              {order.deliveryMethod === "SHOP_PICKUP" ? "Shop pickup" : order.deliveryMethod === "COLLECTION" ? "Collection point" : "Doorstep delivery"}
              {order.pickupPoint ? `: ${order.pickupPoint.name}` : ""}
              {order.pickupPoint?.hours ? ` (${order.pickupPoint.hours})` : ""}
            </p>
            {order.pickupPoint && (
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${order.pickupPoint.latitude},${order.pickupPoint.longitude}`} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-700 underline print:hidden">Directions to pickup point</a>
            )}
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-semibold uppercase text-gray-500">Payment</p>
            <p className="font-semibold">{order.paymentMethod === "UPI" ? "UPI" : "Cash on Delivery"} · {pretty(order.paymentStatus)}</p>
            <p className="text-gray-600">Placed {dateTime(order.createdAt)}</p>
          </div>
        </div>
        <table className="w-full text-sm">
          <thead className="border-b text-left text-xs uppercase text-gray-500">
            <tr><th className="py-2">#</th><th>Item</th><th className="text-right">Qty</th><th className="text-right">MRP</th><th className="text-right">Rate</th><th className="text-right">Amount</th></tr>
          </thead>
          <tbody>
            {order.items.map((i, n) => (
              <tr key={i.id} className="border-b border-gray-100">
                <td className="py-2">{n + 1}</td><td>{i.name} <span className="text-gray-500">({i.unit})</span></td>
                <td className="text-right">{i.qty}</td><td className="text-right text-gray-500">{inr(i.mrp)}</td>
                <td className="text-right">{inr(i.price)}</td><td className="text-right font-semibold">{inr(i.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="ml-auto mt-3 max-w-xs space-y-1 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{inr(order.subtotal)}</span></div>
          {Number(order.discount) > 0 && <div className="flex justify-between text-brand-700"><span>Discount{order.couponCode ? ` (${order.couponCode})` : ""}{order.pointsUsed ? ` + ${order.pointsUsed} pts` : ""}</span><span>−{inr(order.discount)}</span></div>}
          <div className="flex justify-between"><span>Delivery</span><span>{Number(order.deliveryFee) ? inr(order.deliveryFee) : "Free"}</span></div>
          <div className="flex justify-between border-t pt-1 text-base font-bold"><span>Grand Total</span><span>{inr(order.total)}</span></div>
          {order.pointsEarned > 0 && <p className="text-xs text-brand-700">You earned {order.pointsEarned} shopping credit points</p>}
        </div>
      </Card>

      {mine && (
        <div className="no-print flex flex-wrap gap-2">
          {(["PENDING", "CONFIRMED"].includes(order.status) || (order.status === "PAYMENT_REVIEW" && order.paymentStatus === "FAILED")) && <Button variant="danger" onClick={cancel}>{order.status === "PAYMENT_REVIEW" ? "Cancel request" : "Cancel order"}</Button>}
          {order.status === "DELIVERED" && !order.returns?.some((r) => ["REQUESTED", "APPROVED"].includes(r.status)) && (
            <Button variant="outline" onClick={() => setModal("return")}>Request return / refund</Button>
          )}
          <Button variant="outline" onClick={() => setModal("complaint")}>Report a problem</Button>
        </div>
      )}
      {order.returns && order.returns.length > 0 && (
        <Card className="no-print text-sm">
          <p className="mb-2 font-semibold">Returns</p>
          {order.returns.map((r) => <p key={r.id} className="flex items-center gap-2"><StatusBadge status={r.status} /> {r.reason}</p>)}
        </Card>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal === "return" ? "Request a return" : "Report a problem"}>
        <Field label={modal === "return" ? "Why do you want to return this order?" : "Describe the problem"}>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} minLength={5} />
        </Field>
        <Button className="mt-4 w-full" loading={busy} disabled={text.trim().length < 5} onClick={sendSupport}>Submit</Button>
      </Modal>
    </div>
  );
}

export default function OrderPage() {
  return <RequireAuth><OrderInner /></RequireAuth>;
}
