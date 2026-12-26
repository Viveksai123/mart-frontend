"use client";
import { useState } from "react";
import { FileSpreadsheet, Download } from "lucide-react";
import { Button, Card, Field, Input, PageHeader, useToast } from "@/components/ui";
import { download } from "@/lib/api";

const today = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
const monthStart = () => today().slice(0, 8) + "01";

const REPORTS = [
  {
    key: "orders",
    title: "Orders & payments",
    file: "orders-payments.xlsx",
    sheets: ["Summary", "Orders – customer, location, zone, warehouse, totals, UTR, invoice, delivery", "Order items", "Payments – UPI / cash, verified by"],
  },
  {
    key: "referrals",
    title: "Referrals, credits & commissions",
    file: "referrals-points-commissions.xlsx",
    sheets: ["Commission summary per person", "Commission ledger (created only after delivery)", "Referrals – who invited whom", "Shopping credits by order", "Credit balances"],
  },
] as const;

export default function ReportsPage() {
  const toast = useToast();
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(today());
  const [busy, setBusy] = useState<string | null>(null);

  const get = async (key: string, file: string) => {
    setBusy(key);
    try {
      const q = new URLSearchParams();
      if (from) q.set("from", from);
      if (to) q.set("to", to);
      await download(`/reports/export/${key}?${q}`, file);
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Reports & Excel" sub="Download Excel workbooks for accounts and audits. Dates use Indian time." />
      <Card className="flex flex-wrap items-end gap-3">
        <Field label="From"><Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label="To"><Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></Field>
        <div className="flex gap-2 pb-0.5">
          <Button variant="ghost" size="sm" onClick={() => { setFrom(monthStart()); setTo(today()); }}>This month</Button>
          <Button variant="ghost" size="sm" onClick={() => { setFrom(""); setTo(""); }}>All time</Button>
        </div>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        {REPORTS.map((r) => (
          <Card key={r.key} className="flex flex-col">
            <div className="flex items-start gap-3">
              <span className="rounded-lg bg-brand-50 p-2 text-brand-700"><FileSpreadsheet className="h-5 w-5" /></span>
              <div>
                <h2 className="font-semibold text-gray-900">{r.title}</h2>
                <p className="text-xs text-gray-500">{r.file}</p>
              </div>
            </div>
            <ul className="mt-3 flex-1 space-y-1 text-sm text-gray-600">
              {r.sheets.map((s) => <li key={s} className="border-l-2 border-brand-100 pl-2">{s}</li>)}
            </ul>
            <Button className="mt-4" loading={busy === r.key} onClick={() => get(r.key, r.file)}><Download className="h-4 w-4" /> Download Excel</Button>
          </Card>
        ))}
      </div>
      <p className="text-xs text-gray-500">Commissions and shopping credits are created only when the admin confirms an order as delivered (and it is paid). Cancellations and returns appear as reversals.</p>
    </div>
  );
}
