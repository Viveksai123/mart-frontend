"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { IndianRupee, ShoppingBag, Target, UserPlus, Users, Wallet } from "lucide-react";
import { ReferralCard } from "@/components/ReferralCard";
import { RequireAuth } from "@/components/RequireAuth";
import { StatusBadge } from "@/components/StatusBadge";
import { Button, Card, Field, Input, Modal, PageHeader, Select, StatCard, Table, Td, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { date, inr, pretty } from "@/lib/format";
import type { User, Village } from "@/lib/types";

interface Earnings {
  summary: { pending: number; approved: number; paidOut: number; inProcess: number; available: number };
  ledger: { id: string; type: string; amount: string; baseAmount: string; rate?: string | null; status: string; note?: string | null; createdAt: string; order?: { orderNo: string } | null }[];
  payouts: { id: string; amount: string; status: string; upiId?: string | null; reference?: string | null; requestedAt: string; note?: string | null }[];
  fees: { id: string; period: string; amount: string; status: string; description?: string | null }[];
}
interface Perf { monthlyTarget: number; monthSales: number; monthOrders: number; totalSales: number; totalOrders: number; customers: number; months: { month: string; sales: number }[] }

function AssociateInner() {
  const { user } = useAuth();
  const { setContext, clear } = useCart();
  const router = useRouter();
  const toast = useToast();
  const [earn, setEarn] = useState<Earnings | null>(null);
  const [perf, setPerf] = useState<Perf | null>(null);
  const [customers, setCustomers] = useState<User[]>([]);
  const [villages, setVillages] = useState<Village[]>([]);
  const [payOpen, setPayOpen] = useState(false);
  const [regOpen, setRegOpen] = useState(false);
  const [payout, setPayout] = useState({ amount: "", upiId: "" });
  const [reg, setReg] = useState({ name: "", email: "", phone: "", addressLine: "", pincode: "", villageId: "" });
  const [busy, setBusy] = useState(false);

  const load = () => {
    api<Earnings>("/commissions/me").then(setEarn).catch(() => {});
    api<Perf>("/commissions/me/performance").then(setPerf).catch(() => {});
    api<User[]>("/users").then(setCustomers).catch(() => {});
  };
  useEffect(() => {
    load();
    api<Village[]>("/locations/villages").then(setVillages).catch(() => {});
  }, []);

  const orderFor = (c: User) => {
    clear();
    setContext({ customerId: c.id, customerName: c.name });
    router.push("/products");
  };

  const requestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/commissions/payouts", { body: { amount: Number(payout.amount), upiId: payout.upiId } });
      toast("Payout requested");
      setPayOpen(false);
      load();
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const register = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = Object.fromEntries(Object.entries(reg).filter(([, v]) => v !== ""));
      await api("/users/customers", { body });
      toast("Customer registered. They can log in with this Google email.");
      setRegOpen(false);
      setReg({ name: "", email: "", phone: "", addressLine: "", pincode: "", villageId: "" });
      load();
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const targetPct = perf && perf.monthlyTarget ? Math.min(100, Math.round((perf.monthSales / perf.monthlyTarget) * 100)) : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6">
      <PageHeader title="Sales & Earnings" sub={`Associate ID ${user!.referralCode} · ${pretty(user!.role)}`}
        actions={<>
          <Button variant="secondary" onClick={() => setRegOpen(true)}><UserPlus className="h-4 w-4" /> Register customer</Button>
          <Button onClick={() => setPayOpen(true)} disabled={!earn?.summary.available}><Wallet className="h-4 w-4" /> Request payout</Button>
        </>} />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <ReferralCard code={user!.referralCode} title="Associate ID / Referral code" />
        <Card>
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 font-bold"><Target className="h-5 w-5 text-brand-600" /> This month</p>
            <p className="text-sm text-gray-600">{perf?.monthOrders ?? 0} delivered orders</p>
          </div>
          <p className="mt-2 text-3xl font-semibold text-brand-800">{inr(perf?.monthSales)}</p>
          {perf?.monthlyTarget ? (
            <>
              <div className="mt-3 h-3 overflow-hidden rounded-full bg-gray-100" role="progressbar" aria-valuenow={targetPct} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-sun-400" style={{ width: `${targetPct}%` }} />
              </div>
              <p className="mt-1 text-xs text-gray-600">{targetPct}% of monthly target {inr(perf.monthlyTarget)}</p>
            </>
          ) : <p className="mt-2 text-xs text-gray-500">No monthly target set yet.</p>}
          <div className="mt-3 h-36">
            <ResponsiveContainer>
              <BarChart data={perf?.months ?? []}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" fontSize={11} />
                <YAxis fontSize={11} width={45} />
                <Tooltip formatter={(v) => inr(Number(v))} />
                <Bar dataKey="sales" fill="#16803c" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Available to withdraw" value={inr(earn?.summary.available)} icon={<Wallet className="h-5 w-5" />} />
        <StatCard label="Pending approval" value={inr(earn?.summary.pending)} icon={<IndianRupee className="h-5 w-5" />} tone="yellow" />
        <StatCard label="Paid out" value={inr(earn?.summary.paidOut)} icon={<ShoppingBag className="h-5 w-5" />} tone="blue" />
        <StatCard label="My customers" value={perf?.customers ?? 0} icon={<Users className="h-5 w-5" />} />
      </div>
      <p className="rounded-xl bg-brand-50 px-4 py-3 text-xs text-brand-900">
        Commission is earned only on <b>completed & paid</b> sales after cancellations and refunds (up to 2% of eligible net sales). There is no income for joining or recruiting.
      </p>

      <section>
        <h2 className="mb-2 font-semibold">My customers</h2>
        <Table head={["Name", "Phone", "Village", "Orders", "Joined", ""]} empty={!customers.length}>
          {customers.map((c) => (
            <tr key={c.id}>
              <Td className="font-medium">{c.name}<p className="text-xs text-gray-500">{c.email}</p></Td>
              <Td>{c.phone ?? "—"}</Td><Td>{c.village?.name ?? "—"}</Td><Td>{c._count?.orders ?? 0}</Td><Td>{date(c.createdAt)}</Td>
              <Td><Button size="sm" variant="secondary" onClick={() => orderFor(c)}>Create order</Button></Td>
            </tr>
          ))}
        </Table>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Commission history</h2>
        <Table head={["Date", "Type", "Order", "Base", "Rate", "Amount", "Status"]} empty={!earn?.ledger.length}>
          {earn?.ledger.map((l) => (
            <tr key={l.id}>
              <Td>{date(l.createdAt)}</Td><Td>{pretty(l.type)}</Td><Td className="font-mono text-xs">{l.order?.orderNo ?? "—"}</Td>
              <Td>{inr(l.baseAmount)}</Td><Td>{l.rate ? `${Number(l.rate)}%` : "—"}</Td>
              <Td className={Number(l.amount) < 0 ? "font-semibold text-red-600" : "font-semibold"}>{inr(l.amount)}</Td><Td><StatusBadge status={l.status} /></Td>
            </tr>
          ))}
        </Table>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Payout requests</h2>
        <Table head={["Requested", "Amount", "UPI ID", "Status", "Reference"]} empty={!earn?.payouts.length}>
          {earn?.payouts.map((p) => (
            <tr key={p.id}><Td>{date(p.requestedAt)}</Td><Td className="font-semibold">{inr(p.amount)}</Td><Td>{p.upiId}</Td><Td><StatusBadge status={p.status} /></Td><Td className="font-mono text-xs">{p.reference ?? p.note ?? "—"}</Td></tr>
          ))}
        </Table>
      </section>

      <Modal open={payOpen} onClose={() => setPayOpen(false)} title="Request payout">
        <form onSubmit={requestPayout} className="space-y-3">
          <p className="text-sm">Available: <b>{inr(earn?.summary.available)}</b></p>
          <Field label="Amount (₹)"><Input type="number" min={1} max={earn?.summary.available} step="0.01" value={payout.amount} onChange={(e) => setPayout({ ...payout, amount: e.target.value })} required /></Field>
          <Field label="Your UPI ID" hint="Money will be sent to this UPI ID"><Input value={payout.upiId} onChange={(e) => setPayout({ ...payout, upiId: e.target.value })} placeholder="name@okaxis" required /></Field>
          <Button type="submit" loading={busy} className="w-full">Request</Button>
        </form>
      </Modal>

      <Modal open={regOpen} onClose={() => setRegOpen(false)} title="Register a new customer">
        <form onSubmit={register} className="grid gap-3 sm:grid-cols-2">
          <Field label="Full name"><Input value={reg.name} onChange={(e) => setReg({ ...reg, name: e.target.value })} required /></Field>
          <Field label="Mobile"><Input value={reg.phone} onChange={(e) => setReg({ ...reg, phone: e.target.value })} pattern="[6-9][0-9]{9}" maxLength={10} required /></Field>
          <div className="sm:col-span-2"><Field label="Google email" hint="Customer logs in with this Gmail"><Input type="email" value={reg.email} onChange={(e) => setReg({ ...reg, email: e.target.value })} required /></Field></div>
          <div className="sm:col-span-2"><Field label="Address"><Input value={reg.addressLine} onChange={(e) => setReg({ ...reg, addressLine: e.target.value })} /></Field></div>
          <Field label="Village">
            <Select value={reg.villageId} onChange={(e) => setReg({ ...reg, villageId: e.target.value })}>
              <option value="">—</option>
              {villages.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </Select>
          </Field>
          <Field label="Pincode"><Input value={reg.pincode} onChange={(e) => setReg({ ...reg, pincode: e.target.value })} pattern="[0-9]{6}" maxLength={6} /></Field>
          <Button type="submit" loading={busy} className="sm:col-span-2">Register</Button>
        </form>
      </Modal>
    </div>
  );
}

export default function AssociatePage() {
  return <RequireAuth roles={["SALES_ASSOCIATE", "VILLAGE_COORDINATOR", "MANDAL_COORDINATOR", "DISTRICT_MANAGER", "CUSTOMER"]}><AssociateInner /></RequireAuth>;
}
