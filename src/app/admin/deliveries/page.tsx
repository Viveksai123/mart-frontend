"use client";
import { useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { PageHeader, Pagination, SearchBox, Select, Spinner, Table, Td } from "@/components/ui";
import { dateTime, inr, pretty } from "@/lib/format";
import { useDebounced, usePaged } from "@/lib/paging";

interface D { id: string; status: string; scheduledAt?: string | null; deliveredAt?: string | null; reportedAt?: string | null; fee?: string | null; partner?: { name: string; phone?: string | null } | null; order: { orderNo: string; customerName: string; addressLine: string; status: string; total: string } }

export default function Deliveries() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const p = usePaged<D>("/deliveries", { q: useDebounced(q), status });
  return (
    <div>
      <PageHeader title="Deliveries" sub="Dispatch from Orders. Partners report hand-over from their phone; only the admin confirms an order as delivered (in Orders)." />
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchBox value={q} onChange={setQ} placeholder="Order no, customer, phone or partner" />
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-auto" aria-label="Status">
          <option value="">All statuses</option>
          {["ASSIGNED", "PICKED", "DELIVERED", "FAILED"].map((s) => <option key={s} value={s}>{pretty(s)}</option>)}
        </Select>
      </div>
      {!p.items ? <Spinner /> : (
        <>
          <Table head={["Order", "Customer", "Partner", "Scheduled", "Delivered", "Amount", "Status"]} empty={!p.items.length}>
            {p.items.map((d) => (
              <tr key={d.id}>
                <Td className="font-mono text-xs">{d.order.orderNo}</Td><Td>{d.order.customerName}<p className="text-xs text-gray-500">{d.order.addressLine}</p></Td>
                <Td>{d.partner?.name ?? "—"}<p className="text-xs text-gray-500">{d.partner?.phone}</p></Td>
                <Td>{dateTime(d.scheduledAt)}</Td><Td>{dateTime(d.deliveredAt)}</Td><Td className="tabular-nums">{inr(d.order.total)}</Td>
                <Td><StatusBadge status={d.status} />{d.reportedAt && d.status !== "DELIVERED" && <p className="mt-1 text-xs font-medium text-amber-700">Partner reported hand-over · confirm in Orders</p>}</Td>
              </tr>
            ))}
          </Table>
          <Pagination page={p.page} pages={p.pages} total={p.total} pageSize={p.pageSize} onPage={p.setPage} onPageSize={p.setPageSize} loading={p.loading} />
        </>
      )}
    </div>
  );
}
