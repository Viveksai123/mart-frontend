"use client";
import { useEffect, useState } from "react";
import { MapPin, Phone, Truck } from "lucide-react";
import { RequireAuth } from "@/components/RequireAuth";
import { StatusBadge } from "@/components/StatusBadge";
import { Button, Card, Empty, PageHeader, Spinner, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { dateTime, inr } from "@/lib/format";
import type { Order } from "@/lib/types";

interface Delivery { id: string; status: string; scheduledAt?: string | null; reportedAt?: string | null; notes?: string | null; order: Order }

function DeliveryInner() {
  const toast = useToast();
  const [list, setList] = useState<Delivery[] | null>(null);
  const load = () => api<Delivery[]>("/deliveries/mine").then(setList).catch(() => setList([]));
  useEffect(() => { load(); }, []);

  const update = async (d: Delivery, status: string, reportDelivered = false) => {
    if (reportDelivered && d.order.paymentMethod === "COD" && !confirm(`Collected ${inr(d.order.total)} cash from the customer?`)) return;
    try {
      await api(`/deliveries/${d.id}`, { method: "PATCH", body: { status, reportDelivered: reportDelivered || undefined } });
      toast(reportDelivered ? "Reported to admin – they will confirm the delivery" : "Updated");
      load();
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  if (!list) return <Spinner />;
  const active = list.filter((d) => !["DELIVERED"].includes(d.status));
  const done = list.filter((d) => d.status === "DELIVERED");

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-6">
      <PageHeader title="My Deliveries" sub={`${active.length} to deliver · ${done.length} completed`} />
      {active.length === 0 && <Empty icon={<Truck className="h-10 w-10" />} title="No pending deliveries" />}
      {active.map((d) => (
        <Card key={d.id}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono font-semibold">{d.order.orderNo}</span><StatusBadge status={d.status} />
            <span className="ml-auto text-lg font-bold">{d.order.paymentMethod === "COD" ? `Collect ${inr(d.order.total)}` : "Prepaid"}</span>
          </div>
          <p className="mt-2 font-semibold">{d.order.customerName}</p>
          <p className="flex items-start gap-1 text-sm text-gray-700"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {d.order.addressLine}{d.order.village ? `, ${d.order.village.name}` : ""} {d.order.pincode}</p>
          <div className="mt-1 flex flex-wrap gap-4">
            <a href={`tel:${d.order.phone}`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700"><Phone className="h-4 w-4" /> {d.order.phone}</a>
            {d.order.latitude != null && d.order.longitude != null && (
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${d.order.latitude},${d.order.longitude}`} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700"><MapPin className="h-4 w-4" /> Navigate</a>
            )}
          </div>
          {d.scheduledAt && <p className="text-xs text-gray-500">Scheduled {dateTime(d.scheduledAt)}</p>}
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer text-gray-600">{d.order.items.length} items</summary>
            <ul className="mt-1 list-inside list-disc text-gray-700">{d.order.items.map((i) => <li key={i.id}>{i.name} ({i.unit}) × {i.qty}</li>)}</ul>
          </details>
          <div className="mt-3 flex flex-wrap gap-2">
            {d.status === "ASSIGNED" && <Button variant="secondary" onClick={() => update(d, "PICKED")}>Picked up</Button>}
            {d.reportedAt
              ? <span className="self-center text-sm font-medium text-brand-700">Handed over · waiting for admin confirmation</span>
              : <Button onClick={() => update(d, "PICKED", true)}>Handed over to customer</Button>}
            {!d.reportedAt && <Button variant="outline" onClick={() => update(d, "FAILED")}>Could not deliver</Button>}
          </div>
        </Card>
      ))}
      {done.length > 0 && (
        <details>
          <summary className="cursor-pointer font-semibold">Completed ({done.length})</summary>
          <ul className="mt-2 space-y-2">{done.map((d) => <li key={d.id} className="rounded-xl bg-white p-3 text-sm">{d.order.orderNo} · {d.order.customerName} · {inr(d.order.total)}</li>)}</ul>
        </details>
      )}
    </div>
  );
}

export default function DeliveryPage() {
  return <RequireAuth roles={["DELIVERY_PARTNER"]}><DeliveryInner /></RequireAuth>;
}
