"use client";
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Download, ShieldCheck } from "lucide-react";
import { Button, Card, cx, Field, Input, Modal, PageHeader, Spinner, useToast } from "@/components/ui";
import { api, download } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { pretty } from "@/lib/format";

type Scope = "activity" | "members" | "inventory" | "catalog" | "setup";
interface Summary {
  confirmPhrase: string;
  kept: { defaultProducts: number; defaultCategories: number; superAdmin: string };
  scopes: Record<Scope, Record<string, number>>;
}

const SCOPES: { key: Scope; title: string; body: string }[] = [
  { key: "activity", title: "Orders & money", body: "Orders, payments, invoices, deliveries, returns, complaints, commission entries, service fees, payouts, group orders. Credits (points) and coupon usage go back to zero." },
  { key: "members", title: "Logins (members & staff)", body: "Every account except the super admin, with their linked logins and referral links. Also clears orders & money, because those belong to members." },
  { key: "inventory", title: "Warehouse history", body: "Purchase orders, stock batches, stock in/out history and suppliers. Current stock counts on products are not changed." },
  { key: "catalog", title: "Products, categories & coupons added by admin", body: "Only the ones you added. Default products and categories are kept. Products still used by kept orders are switched off instead of deleted." },
  { key: "setup", title: "Zones, warehouses & locations", body: "Delivery zones, pickup points, warehouses, districts, mandals and villages." },
];

export default function Maintenance() {
  const { user } = useAuth();
  const toast = useToast();
  const [sum, setSum] = useState<Summary | null>(null);
  const [sel, setSel] = useState<Scope[]>(["activity", "members"]);
  const [open, setOpen] = useState(false);
  const [phrase, setPhrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [dl, setDl] = useState<string | null>(null);
  const [result, setResult] = useState<Record<string, number> | null>(null);
  const isAdmin = user?.role === "SUPER_ADMIN";

  const load = useCallback(() => { api<Summary>("/admin/maintenance/summary").then(setSum).catch((e) => toast(e.message, "error")); }, [toast]);
  useEffect(() => { if (isAdmin) load(); }, [isAdmin, load]);

  if (!isAdmin) return <p className="text-sm text-gray-600">Only the super admin can open this page.</p>;
  if (!sum) return <Spinner />;

  // members always includes activity (server enforces the same)
  const effective = new Set<Scope>(sel.includes("members") ? [...sel, "activity"] : sel);
  const toggle = (k: Scope) => setSel(sel.includes(k) ? sel.filter((x) => x !== k) : [...sel, k]);
  const total = (k: Scope) => Object.values(sum.scopes[k]).reduce((a, b) => a + b, 0);

  const backup = async (key: "orders" | "referrals") => {
    setDl(key);
    try {
      await download(`/reports/export/${key}?from=2000-01-01&to=${new Date().toISOString().slice(0, 10)}`, `${key}-backup.xlsx`);
    } catch (e) { toast((e as Error).message, "error"); }
    setDl(null);
  };

  const clear = async () => {
    setBusy(true);
    try {
      const r = await api<{ removed: Record<string, number> }>("/admin/maintenance/clear", { body: { scopes: [...effective], confirm: phrase } });
      setResult(r.removed);
      setOpen(false);
      setPhrase("");
      toast("Data cleared");
      load();
    } catch (e) { toast((e as Error).message, "error"); }
    setBusy(false);
  };

  return (
    <div className="max-w-4xl">
      <PageHeader title="Clear data" sub="Remove test or old data before going live. Super admin only. This cannot be undone." />

      <Card className="mb-4 border-amber-200 bg-amber-50">
        <div className="flex gap-3">
          <Download className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div className="flex-1">
            <p className="font-medium text-amber-900">Download a backup first</p>
            <p className="mt-0.5 text-sm text-amber-800">The Excel reports read live data, so anything you clear also disappears from future Excel downloads. Keep a copy of everything up to today.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" variant="outline" loading={dl === "orders"} onClick={() => backup("orders")}>Payments & orders Excel</Button>
              <Button size="sm" variant="outline" loading={dl === "referrals"} onClick={() => backup("referrals")}>Referrals & points Excel</Button>
            </div>
          </div>
        </div>
      </Card>

      <Card className="mb-4">
        <div className="flex gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
          <div className="text-sm text-gray-700">
            <p className="font-medium text-gray-900">Always kept</p>
            <p className="mt-0.5">{sum.kept.defaultCategories} default categories and {sum.kept.defaultProducts} default products (with your current prices and stock), commission rates, settings, the super admin login ({sum.kept.superAdmin}) and the audit log.</p>
          </div>
        </div>
      </Card>

      <h2 className="mb-2 text-sm font-semibold text-gray-900">Choose what to clear</h2>
      <div className="space-y-2">
        {SCOPES.map((s) => {
          const on = effective.has(s.key);
          const forced = s.key === "activity" && sel.includes("members");
          return (
            <label key={s.key} className={cx("flex cursor-pointer gap-3 rounded-xl border bg-white p-4 transition-colors", on ? "border-red-300 ring-1 ring-red-200" : "border-gray-200 hover:border-gray-300")}>
              <input type="checkbox" className="mt-1 h-4 w-4 accent-red-600" checked={on} disabled={forced} onChange={() => toggle(s.key)} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-gray-900">{s.title}{forced && <span className="ml-2 text-xs font-normal text-gray-500">(included with logins)</span>}</p>
                  <span className="text-xs tabular-nums text-gray-500">{total(s.key).toLocaleString("en-IN")} records</span>
                </div>
                <p className="mt-0.5 text-sm text-gray-600">{s.body}</p>
                <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500">
                  {Object.entries(sum.scopes[s.key]).map(([k, v]) => <span key={k}>{pretty(k.replace(/([A-Z])/g, "_$1"))}: <b className="font-medium text-gray-800">{v}</b></span>)}
                </p>
              </div>
            </label>
          );
        })}
      </div>

      <div className="mt-5 flex justify-end">
        <Button variant="danger" disabled={!effective.size} onClick={() => setOpen(true)}><AlertTriangle className="h-4 w-4" /> Clear selected data</Button>
      </div>

      {result && (
        <Card className="mt-5">
          <p className="mb-2 font-medium text-gray-900">Last clear</p>
          <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-600">
            {Object.entries(result).filter(([, v]) => v > 0).map(([k, v]) => <span key={k}>{pretty(k.replace(/([A-Z])/g, "_$1"))}: <b>{v}</b></span>)}
          </p>
        </Card>
      )}

      <Modal open={open} onClose={() => !busy && setOpen(false)} title="Clear data permanently?">
        <p className="text-sm text-gray-700">This deletes:</p>
        <ul className="my-2 list-disc pl-5 text-sm text-gray-800">
          {SCOPES.filter((s) => effective.has(s.key)).map((s) => <li key={s.key}>{s.title} ({total(s.key).toLocaleString("en-IN")} records)</li>)}
        </ul>
        <p className="mb-3 text-sm text-red-700">This cannot be undone. Everything is cleared together, or nothing is.</p>
        <Field label={`Type ${sum.confirmPhrase} to confirm`}>
          <Input value={phrase} onChange={(e) => setPhrase(e.target.value)} placeholder={sum.confirmPhrase} autoFocus />
        </Field>
        <Button variant="danger" className="mt-4 w-full" loading={busy} disabled={phrase.trim().toUpperCase() !== sum.confirmPhrase} onClick={clear}>Clear permanently</Button>
      </Modal>
    </div>
  );
}
