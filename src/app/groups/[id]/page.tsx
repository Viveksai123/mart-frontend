"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Printer, ShoppingCart } from "lucide-react";
import { RequireAuth } from "@/components/RequireAuth";
import { StatusBadge } from "@/components/StatusBadge";
import { Button, Card, Select, Spinner, StatCard, Table, Td, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { date, dateTime, inr } from "@/lib/format";
import type { Order } from "@/lib/types";

interface GroupDetail {
  id: string; code: string; name: string; description?: string | null; status: string; closesAt: string; deliveryDate?: string | null;
  village?: { name: string; mandal: { name: string } } | null; coordinator: { id: string; name: string; phone?: string | null };
  members: { id: string; familyName?: string | null; user: { id: string; name: string; phone?: string | null } }[];
  orders: (Pick<Order, "id" | "orderNo" | "userId" | "customerName" | "total" | "status" | "paymentStatus" | "paymentMethod" | "items">)[];
  isManager: boolean; isMember: boolean;
  bulkList?: { productId: string; name: string; unit: string; qty: number; amount: number; retail: number }[];
  summary: { families: number; orders: number; totalAmount: number; retailAmount: number; savings: number };
}

function GroupInner() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { setContext, lines, clear } = useCart();
  const [g, setG] = useState<GroupDetail | null>(null);

  const load = () => api<GroupDetail>(`/groups/${id}`).then(setG).catch((e) => toast(e.message, "error"));
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!g) return <Spinner />;
  const open = g.status === "OPEN" && new Date(g.closesAt) > new Date();

  const shop = async () => {
    if (!g.isMember) await api(`/groups/${id}/join`, { body: {} }).catch(() => {});
    if (lines.length) clear();
    setContext({ groupOrderId: g.id, groupName: g.name });
    router.push("/products");
  };

  const setStatus = async (status: string) => {
    try {
      await api(`/groups/${id}`, { method: "PATCH", body: { status } });
      toast("Group updated");
      load();
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-4 px-4 py-6">
      <Link href="/groups" className="no-print flex items-center gap-1 text-sm font-medium text-brand-700"><ArrowLeft className="h-4 w-4" /> All groups</Link>
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2"><h1 className="text-2xl font-semibold tracking-tight text-gray-900">{g.name}</h1><StatusBadge status={g.status} /></div>
            <p className="text-sm text-gray-600">{g.village ? `${g.village.name}, ${g.village.mandal.name}` : "Any village"} · Coordinator {g.coordinator.name} {g.coordinator.phone}</p>
            <p className="mt-1 text-sm">Group code <b className="font-mono">{g.code}</b> · Closes {dateTime(g.closesAt)}{g.deliveryDate ? ` · Delivery ${date(g.deliveryDate)}` : ""}</p>
            {g.description && <p className="mt-2 text-sm text-gray-700">{g.description}</p>}
          </div>
          {open && <Button variant="sun" size="lg" onClick={shop} className="no-print"><ShoppingCart className="h-5 w-5" /> Add my family&apos;s list</Button>}
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Families" value={g.summary.families} />
        <StatCard label="Orders" value={g.summary.orders} />
        <StatCard label="Group total" value={inr(g.summary.totalAmount)} />
        <StatCard label="Total savings" value={inr(g.summary.savings)} tone="yellow" sub="vs normal price" />
      </div>

      {g.isManager && (
        <>
          <Card className="no-print flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold">Coordinator actions:</span>
            <Select value={g.status} onChange={(e) => setStatus(e.target.value)} className="w-auto" aria-label="Group status">
              {["OPEN", "CLOSED", "ORDERED", "DELIVERED", "CANCELLED"].map((s) => <option key={s}>{s}</option>)}
            </Select>
            <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print bulk list</Button>
          </Card>
          <div>
            <h2 className="mb-2 font-semibold">Combined bulk purchase list</h2>
            <Table head={["Item", "Unit", "Total qty", "Group amount", "Retail value"]} empty={!g.bulkList?.length}>
              {g.bulkList?.map((b) => (
                <tr key={b.productId}><Td className="font-medium">{b.name}</Td><Td>{b.unit}</Td><Td className="font-bold">{b.qty}</Td><Td>{inr(b.amount)}</Td><Td className="text-gray-500">{inr(b.retail)}</Td></tr>
              ))}
            </Table>
          </div>
        </>
      )}

      <div>
        <h2 className="mb-2 font-semibold">{g.isManager ? "Family bills" : "My orders in this group"}</h2>
        <Table head={["Order", "Family", "Items", "Amount", "Payment", "Status"]} empty={!g.orders.length}>
          {g.orders.map((o) => (
            <tr key={o.id}>
              <Td><Link href={`/orders/${o.id}`} className="font-mono text-brand-700 underline">{o.orderNo}</Link></Td>
              <Td>{o.customerName}</Td><Td>{o.items.reduce((s, i) => s + i.qty, 0)}</Td><Td className="font-semibold">{inr(o.total)}</Td>
              <Td>{o.paymentMethod} <StatusBadge status={o.paymentStatus} payment /></Td><Td><StatusBadge status={o.status} /></Td>
            </tr>
          ))}
        </Table>
      </div>
    </div>
  );
}

export default function GroupPage() {
  return <RequireAuth><GroupInner /></RequireAuth>;
}
