"use client";
import { useState } from "react";
import { Badge, Input, PageHeader, Pagination, SearchBox, Spinner, Table, Td } from "@/components/ui";
import { dateTime, pretty } from "@/lib/format";
import { useDebounced, usePaged } from "@/lib/paging";

interface Log { id: string; action: string; entity: string; entityId?: string | null; details?: unknown; createdAt: string; user?: { name: string; email: string; role: string } | null }

export default function Audit() {
  const [entity, setEntity] = useState("");
  const [q, setQ] = useState("");
  const filters = { entity: useDebounced(entity), q: useDebounced(q) };
  const p = usePaged<Log>("/audit-logs", filters, { pageSize: 50 });
  return (
    <div>
      <PageHeader title="Audit logs" sub="Every important action is recorded" />
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchBox value={q} onChange={setQ} placeholder="Search action, person or record id" />
        <Input value={entity} onChange={(e) => setEntity(e.target.value)} placeholder="Entity (Order, Product, Payout…)" className="max-w-xs" />
      </div>
      {!p.items ? <Spinner /> : (
        <>
          <Table head={["When", "Who", "Action", "Entity", "Details"]} empty={!p.items.length}>
            {p.items.map((l) => (
              <tr key={l.id}>
                <Td className="whitespace-nowrap">{dateTime(l.createdAt)}</Td>
                <Td>{l.user?.name ?? "System"}<p className="text-xs text-gray-500">{l.user ? pretty(l.user.role) : ""}</p></Td>
                <Td><Badge color="blue">{l.action}</Badge></Td>
                <Td>{l.entity}<p className="font-mono text-[10px] text-gray-400">{l.entityId}</p></Td>
                <Td className="max-w-sm"><code className="line-clamp-2 break-all text-xs text-gray-600">{l.details ? JSON.stringify(l.details) : ""}</code></Td>
              </tr>
            ))}
          </Table>
          <Pagination page={p.page} pages={p.pages} total={p.total} pageSize={p.pageSize} onPage={p.setPage} onPageSize={p.setPageSize} loading={p.loading} />
        </>
      )}
    </div>
  );
}
