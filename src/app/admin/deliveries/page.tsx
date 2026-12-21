"use client";
import { useEffect, useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { PageHeader, Spinner, Table, Td } from "@/components/ui";
import { api } from "@/lib/api";
import { dateTime, inr } from "@/lib/format";

interface D { id: string; status: string; scheduledAt?: string | null; deliveredAt?: string | null; fee?: string | null; partner?: { name: string; phone?: string | null } | null; order: { orderNo: string; customerName: string; addressLine: string; status: string; total: string } }

export default function Deliveries() {
  const [list, setList] = useState<D[] | null>(null);
  useEffect(() => { api<D[]>("/deliveries").then(setList).catch(() => setList([])); }, []);
  return (
    <div>
      <PageHeader title="Deliveries" sub="Dispatch orders from Orders → Dispatch. Partners update status from their phone." />
      {!list ? <Spinner /> : (
        <Table head={["Order", "Customer", "Partner", "Scheduled", "Delivered", "Amount", "Status"]} empty={!list.length}>
          {list.map((d) => (
            <tr key={d.id}>
              <Td className="font-mono text-xs">{d.order.orderNo}</Td><Td>{d.order.customerName}<p className="text-xs text-gray-500">{d.order.addressLine}</p></Td>
              <Td>{d.partner?.name ?? "—"}<p className="text-xs text-gray-500">{d.partner?.phone}</p></Td>
              <Td>{dateTime(d.scheduledAt)}</Td><Td>{dateTime(d.deliveredAt)}</Td><Td>{inr(d.order.total)}</Td><Td><StatusBadge status={d.status} /></Td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
