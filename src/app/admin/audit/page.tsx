"use client";
import { useEffect, useState } from "react";
import { Badge, Input, PageHeader, Spinner, Table, Td } from "@/components/ui";
import { api } from "@/lib/api";
import { dateTime, pretty } from "@/lib/format";

interface Log { id: string; action: string; entity: string; entityId?: string | null; details?: unknown; createdAt: string; user?: { name: string; email: string; role: string } | null }

export default function Audit() {
  const [logs, setLogs] = useState<Log[] | null>(null);
  const [entity, setEntity] = useState("");
  useEffect(() => {
    const t = setTimeout(() => api<Log[]>(`/audit-logs?take=300${entity ? `&entity=${entity}` : ""}`).then(setLogs), 300);
    return () => clearTimeout(t);
  }, [entity]);
  return (
    <div>
      <PageHeader title="Audit Logs" sub="Every important action is recorded" />
      <Input value={entity} onChange={(e) => setEntity(e.target.value)} placeholder="Filter by entity (Order, Product, Payout, User…)" className="mb-4 max-w-sm" />
      {!logs ? <Spinner /> : (
        <Table head={["When", "Who", "Action", "Entity", "Details"]} empty={!logs.length}>
          {logs.map((l) => (
            <tr key={l.id}>
              <Td className="whitespace-nowrap">{dateTime(l.createdAt)}</Td>
              <Td>{l.user?.name ?? "System"}<p className="text-xs text-gray-500">{l.user ? pretty(l.user.role) : ""}</p></Td>
              <Td><Badge color="blue">{l.action}</Badge></Td>
              <Td>{l.entity}<p className="font-mono text-[10px] text-gray-400">{l.entityId}</p></Td>
              <Td className="max-w-sm"><code className="line-clamp-2 break-all text-xs text-gray-600">{l.details ? JSON.stringify(l.details) : ""}</code></Td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
