"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, IndianRupee, MessageSquareWarning, PackageCheck, ShoppingBag, Users, Wallet } from "lucide-react";
import { Card, PageHeader, Select, Spinner, StatCard } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { inr, pretty } from "@/lib/format";

interface Dash {
  totals: { revenue: number; paidOrders: number; periodSales: number; periodOrders: number; pendingPayments: number; customers: number; lowStock: number; openComplaints: number; pendingPayouts: number };
  byStatus: { status: string; count: number }[];
  daily: { date: string; sales: number; orders: number }[];
  byDistrict: { name: string; sales: number }[];
  byMandal: { name: string; sales: number }[];
  byVillage: { name: string; sales: number }[];
  topProducts: { name: string; qty: number; sales: number }[];
}

const COLORS = ["#16803c", "#facc15", "#22a04b", "#eab308", "#0f552a", "#86efac", "#fde047"];

function RegionChart({ title, data }: { title: string; data: { name: string; sales: number }[] }) {
  return (
    <Card>
      <h3 className="mb-3 font-semibold">{title}</h3>
      {data.length === 0 ? <p className="py-10 text-center text-sm text-gray-500">No sales yet</p> : (
        <div className="h-56">
          <ResponsiveContainer>
            <BarChart data={data} layout="vertical" margin={{ left: 10 }}>
              <XAxis type="number" fontSize={11} />
              <YAxis type="category" dataKey="name" width={90} fontSize={11} />
              <Tooltip formatter={(v) => inr(Number(v))} />
              <Bar dataKey="sales" fill="#16803c" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [days, setDays] = useState("30");
  const [d, setD] = useState<Dash | null>(null);
  useEffect(() => {
    setD(null);
    api<Dash>(`/reports/dashboard?days=${days}`).then(setD).catch(() => {});
  }, [days]);

  return (
    <div className="space-y-5">
      <PageHeader title={`Welcome back, ${user?.name.split(" ")[0]}`} sub="Business overview"
        actions={<Select value={days} onChange={(e) => setDays(e.target.value)} className="w-auto" aria-label="Period">
          <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last year</option>
        </Select>} />
      {!d ? <Spinner /> : (
        <>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <StatCard label="Total revenue (paid)" value={inr(d.totals.revenue)} icon={<IndianRupee className="h-5 w-5" />} sub={`${d.totals.paidOrders} paid orders`} />
            <StatCard label={`Sales – ${days} days`} value={inr(d.totals.periodSales)} icon={<ShoppingBag className="h-5 w-5" />} tone="blue" sub={`${d.totals.periodOrders} orders`} />
            <StatCard label="Customers" value={d.totals.customers} icon={<Users className="h-5 w-5" />} tone="yellow" />
            <Link href="/admin/orders?paymentStatus=SUBMITTED"><StatCard label="Payments to verify" value={d.totals.pendingPayments} icon={<Wallet className="h-5 w-5" />} tone={d.totals.pendingPayments ? "red" : "green"} /></Link>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Link href="/admin/inventory"><StatCard label="Low stock items" value={d.totals.lowStock} icon={<AlertTriangle className="h-5 w-5" />} tone={d.totals.lowStock ? "red" : "green"} /></Link>
            <Link href="/admin/support"><StatCard label="Open complaints" value={d.totals.openComplaints} icon={<MessageSquareWarning className="h-5 w-5" />} tone={d.totals.openComplaints ? "yellow" : "green"} /></Link>
            <Link href="/admin/commissions"><StatCard label="Payout requests" value={d.totals.pendingPayouts} icon={<PackageCheck className="h-5 w-5" />} tone="blue" /></Link>
          </div>

          <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
            <Card>
              <h3 className="mb-3 font-semibold">Daily sales</h3>
              <div className="h-64">
                <ResponsiveContainer>
                  <AreaChart data={d.daily}>
                    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#16803c" stopOpacity={0.35} /><stop offset="100%" stopColor="#16803c" stopOpacity={0} /></linearGradient></defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" fontSize={11} tickFormatter={(v: string) => v.slice(5)} />
                    <YAxis fontSize={11} width={50} />
                    <Tooltip formatter={(v, n) => (n === "sales" ? inr(Number(v)) : v)} />
                    <Area type="monotone" dataKey="sales" stroke="#16803c" strokeWidth={2} fill="url(#g)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card>
              <h3 className="mb-3 font-semibold">Orders by status</h3>
              <div className="h-48">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={d.byStatus} dataKey="count" nameKey="status" innerRadius={45} outerRadius={75} paddingAngle={2}>
                      {d.byStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v, n) => [v, pretty(String(n))]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 grid grid-cols-2 gap-1 text-xs">
                {d.byStatus.map((s, i) => <li key={s.status} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />{pretty(s.status)}: <b>{s.count}</b></li>)}
              </ul>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <RegionChart title="District-wise sales" data={d.byDistrict} />
            <RegionChart title="Mandal-wise sales" data={d.byMandal} />
            <RegionChart title="Village-wise sales" data={d.byVillage} />
          </div>

          <Card>
            <h3 className="mb-3 font-semibold">Top products</h3>
            {d.topProducts.length === 0 ? <p className="text-sm text-gray-500">No sales yet</p> : (
              <ul className="divide-y divide-gray-100 text-sm">
                {d.topProducts.map((p, i) => (
                  <li key={p.name} className="flex items-center gap-3 py-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sun-100 text-xs font-bold">{i + 1}</span>
                    <span className="flex-1 font-medium">{p.name}</span><span className="text-gray-500">{p.qty} sold</span><span className="w-24 text-right font-semibold">{inr(p.sales)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
