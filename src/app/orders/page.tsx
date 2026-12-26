"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight, Package } from "lucide-react";
import { RequireAuth } from "@/components/RequireAuth";
import { StatusBadge } from "@/components/StatusBadge";
import { Button, Empty, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { dateTime, inr } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import type { Order } from "@/lib/types";

function OrdersInner() {
  const { t } = useLang();
  const [orders, setOrders] = useState<Order[] | null>(null);
  useEffect(() => {
    api<Order[]>("/orders/mine").then(setOrders).catch(() => setOrders([]));
  }, []);
  if (!orders) return <Spinner />;
  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-semibold tracking-tight text-gray-900">{t("myOrders")}</h1>
      {orders.length === 0 ? (
        <Empty icon={<Package className="h-10 w-10" />} title="No orders yet">
          <Link href="/products"><Button>{t("startShopping")}</Button></Link>
        </Empty>
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/orders/${o.id}`} className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 hover:border-brand-500">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold">{o.orderNo}</span>
                    <StatusBadge status={o.status} />
                    {o.paymentMethod === "UPI" && <StatusBadge status={o.paymentStatus} payment />}
                  </div>
                  <p className="mt-1 text-sm text-gray-600">{o.items.length} items · {dateTime(o.createdAt)}</p>
                </div>
                <p className="font-bold">{inr(o.total)}</p>
                <ChevronRight className="h-5 w-5 text-gray-400" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return <RequireAuth><OrdersInner /></RequireAuth>;
}
