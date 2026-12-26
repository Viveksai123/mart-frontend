"use client";
import { useEffect, useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { Button, Card, cx, Field, Input, Modal, PageHeader, Pagination, SearchBox, Select, Table, Td, useToast } from "@/components/ui";
import { useDebounced, usePaged } from "@/lib/paging";
import { api } from "@/lib/api";
import { useSettings } from "@/lib/settings";
import { useAuth } from "@/lib/auth";
import { date, inr, pretty } from "@/lib/format";
import type { User } from "@/lib/types";

interface Rule { id: string; type: string; ratePercent?: string | null; fixedAmount?: string | null; description?: string | null; isActive: boolean }
interface Ledger { id: string; type: string; amount: string; baseAmount: string; rate?: string | null; status: string; note?: string | null; createdAt: string; user: { name: string; email: string; role: string; referralCode: string }; order?: { orderNo: string; status: string } | null }
interface Payout { id: string; amount: string; status: string; upiId?: string | null; reference?: string | null; requestedAt: string; user: { name: string; phone?: string | null; role: string; referralCode: string } }
interface Fee { id: string; period: string; amount: string; status: string; description?: string | null; user: { name: string; role: string } }

type Tab = "ledger" | "payouts" | "fees" | "rules";

export default function Commissions() {
  const settings = useSettings();
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === "SUPER_ADMIN";
  const [tab, setTab] = useState<Tab>("ledger");
  const [rules, setRules] = useState<Rule[]>([]);
  const [status, setStatus] = useState("PENDING");
  const [q, setQ] = useState("");
  const [payStatus, setPayStatus] = useState("");
  const dq = useDebounced(q).trim();
  // Each tab pages on the server; search covers all records
  const ledgerP = usePaged<Ledger>("/commissions/ledger", { status, q: dq }, { enabled: tab === "ledger", pageSize: 50 });
  const payoutsP = usePaged<Payout>("/commissions/payouts", { status: payStatus, q: dq }, { enabled: tab === "payouts" });
  const feesP = usePaged<Fee>("/commissions/service-fees", { q: dq }, { enabled: tab === "fees" });
  const requestedP = usePaged<Payout>("/commissions/payouts", { status: "REQUESTED" }, { pageSize: 5 });
  const ledger = ledgerP.items ?? [];
  const payouts = payoutsP.items ?? [];
  const fees = feesP.items ?? [];
  const [sel, setSel] = useState<string[]>([]);
  const [payDone, setPayDone] = useState<Payout | null>(null);
  const [ref, setRef] = useState("");
  const [manual, setManual] = useState(false);
  const [people, setPeople] = useState<User[]>([]);
  const [m, setM] = useState({ userId: "", type: "BONUS", amount: "", note: "", period: new Date().toISOString().slice(0, 7) });

  const loadRules = () => api<Rule[]>("/commissions/rules").then(setRules).catch(() => {});
  useEffect(() => { loadRules(); }, []);
  const load = () => {
    ledgerP.reload(); payoutsP.reload(); feesP.reload(); requestedP.reload(); loadRules();
    setSel([]);
  };

  const run = async (fn: () => Promise<unknown>, msg: string) => {
    try { await fn(); toast(msg); load(); } catch (e) { toast((e as Error).message, "error"); }
  };

  const saveRule = (r: Rule, patch: Partial<{ ratePercent: number | null; fixedAmount: number | null; isActive: boolean }>) =>
    run(() => api(`/commissions/rules/${r.type}`, { method: "PUT", body: patch }), "Rate updated");

  const openManual = async () => {
    setPeople((await api<User[]>("/users")).filter((u) => u.role !== "CUSTOMER")); // full list for the picker
    setManual(true);
  };

  const pending = ledger.filter((l) => l.status === "PENDING");
  const tabs: [Tab, string][] = [["ledger", "Commission ledger"], ["payouts", `Payouts${requestedP.total ? ` (${requestedP.total} requested)` : ""}`], ["fees", "Service fees"], ["rules", "Rates"]];

  return (
    <div>
      <PageHeader title="Service fees & Payouts" sub="Pay coordinators and delivery partners for real services on completed, paid orders. Reversed automatically on cancellation / refund."
        actions={isAdmin && <Button variant="outline" onClick={openManual}>Add bonus / fee</Button>} />
      {settings && settings.referral_rewards_enabled !== "true" && (
        <p className="mb-4 rounded-xl border border-sun-300 bg-sun-100 px-4 py-3 text-sm text-[#6b4a12]">
          <b>Referral commissions are OFF</b> (business plan: recruitment-linked rewards need legal approval first). No new REFERRAL entries are created.
          Service, management and delivery fees still work. Change this in <a href="/admin/settings" className="underline">Settings → Membership & referrals</a>.
        </p>
      )}
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map(([k, l]) => <button key={k} onClick={() => { setTab(k); setSel([]); }} className={cx("rounded-lg border px-4 py-1.5 text-sm font-medium", tab === k ? "border-brand-800 bg-brand-800 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-gray-300")}>{l}</button>)}
      </div>

      {tab === "ledger" && (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <SearchBox value={q} onChange={setQ} placeholder="Member, email, ID, order no or note" />
            <Select value={status} onChange={(e) => { setStatus(e.target.value); setSel([]); }} className="w-auto" aria-label="Status">
              <option value="">All</option><option value="PENDING">Pending</option><option value="APPROVED">Approved</option><option value="REVERSED">Reversed</option>
            </Select>
            {pending.length > 0 && (
              <>
                <Button variant="outline" size="sm" onClick={() => setSel(sel.length === pending.length ? [] : pending.map((l) => l.id))}>{sel.length === pending.length ? "Clear" : "Select pending on this page"}</Button>
                <Button size="sm" disabled={!sel.length} onClick={() => run(() => api("/commissions/ledger/approve", { body: { ids: sel } }), `${sel.length} entries approved`)}>Approve {sel.length || ""}</Button>
              </>
            )}
          </div>
          <Table head={["", "Date", "Member", "Type", "Order", "Base", "Rate", "Amount", "Status"]} empty={!ledger.length}>
            {ledger.map((l) => (
              <tr key={l.id}>
                <Td>{l.status === "PENDING" && <input type="checkbox" className="h-4 w-4 accent-brand-600" aria-label="Select" checked={sel.includes(l.id)} onChange={(e) => setSel(e.target.checked ? [...sel, l.id] : sel.filter((x) => x !== l.id))} />}</Td>
                <Td>{date(l.createdAt)}</Td>
                <Td>{l.user.name}<p className="text-xs text-gray-500">{pretty(l.user.role)} · {l.user.referralCode}</p></Td>
                <Td>{pretty(l.type)}</Td><Td className="font-mono text-xs">{l.order?.orderNo ?? "—"}</Td>
                <Td>{inr(l.baseAmount)}</Td><Td>{l.rate ? `${Number(l.rate)}%` : "—"}</Td>
                <Td className={cx("font-semibold", Number(l.amount) < 0 && "text-red-600")}>{inr(l.amount)}</Td><Td><StatusBadge status={l.status} /></Td>
              </tr>
            ))}
          </Table>
          <Pagination page={ledgerP.page} pages={ledgerP.pages} total={ledgerP.total} pageSize={ledgerP.pageSize} onPage={(n) => { ledgerP.setPage(n); setSel([]); }} onPageSize={ledgerP.setPageSize} loading={ledgerP.loading} />
        </>
      )}

      {tab === "payouts" && (
        <>
        <div className="mb-3 flex flex-wrap gap-2">
          <SearchBox value={q} onChange={setQ} placeholder="Member, email, phone or UPI ID" />
          <Select value={payStatus} onChange={(e) => setPayStatus(e.target.value)} className="w-auto" aria-label="Payout status">
            <option value="">All</option>{["REQUESTED", "APPROVED", "PAID", "REJECTED"].map((x) => <option key={x} value={x}>{pretty(x)}</option>)}
          </Select>
        </div>
        <Table head={["Requested", "Member", "Amount", "UPI ID", "Status", "Actions"]} empty={!payouts.length}>
          {payouts.map((p) => (
            <tr key={p.id}>
              <Td>{date(p.requestedAt)}</Td><Td>{p.user.name}<p className="text-xs text-gray-500">{pretty(p.user.role)} · {p.user.phone}</p></Td>
              <Td className="font-bold">{inr(p.amount)}</Td><Td className="font-mono text-xs">{p.upiId}</Td>
              <Td><StatusBadge status={p.status} />{p.reference && <p className="font-mono text-xs">{p.reference}</p>}</Td>
              <Td>
                <div className="flex flex-wrap gap-1">
                  {p.status === "REQUESTED" && <Button size="sm" variant="secondary" onClick={() => run(() => api(`/commissions/payouts/${p.id}`, { method: "PATCH", body: { status: "APPROVED" } }), "Approved")}>Approve</Button>}
                  {["REQUESTED", "APPROVED"].includes(p.status) && <Button size="sm" onClick={() => { setPayDone(p); setRef(""); }}>Mark paid</Button>}
                  {["REQUESTED", "APPROVED"].includes(p.status) && <Button size="sm" variant="ghost" onClick={() => { const note = prompt("Reason for rejecting?"); if (note !== null) run(() => api(`/commissions/payouts/${p.id}`, { method: "PATCH", body: { status: "REJECTED", note } }), "Rejected"); }}>Reject</Button>}
                </div>
              </Td>
            </tr>
          ))}
        </Table>
        <Pagination page={payoutsP.page} pages={payoutsP.pages} total={payoutsP.total} pageSize={payoutsP.pageSize} onPage={payoutsP.setPage} onPageSize={payoutsP.setPageSize} loading={payoutsP.loading} />
        </>
      )}

      {tab === "fees" && (
        <>
        <div className="mb-3 flex"><SearchBox value={q} onChange={setQ} placeholder="Member, email, description or period" /></div>
        <Table head={["Period", "Member", "Description", "Amount", "Status", ""]} empty={!fees.length}>
          {fees.map((f) => (
            <tr key={f.id}>
              <Td>{f.period}</Td><Td>{f.user.name}<p className="text-xs text-gray-500">{pretty(f.user.role)}</p></Td><Td>{f.description}</Td><Td className="font-semibold">{inr(f.amount)}</Td><Td><StatusBadge status={f.status} /></Td>
              <Td>{f.status === "PENDING" && <div className="flex gap-1"><Button size="sm" onClick={() => run(() => api(`/commissions/service-fees/${f.id}`, { method: "PATCH", body: { status: "APPROVED" } }), "Approved")}>Approve</Button><Button size="sm" variant="ghost" onClick={() => run(() => api(`/commissions/service-fees/${f.id}`, { method: "PATCH", body: { status: "REVERSED" } }), "Rejected")}>Reject</Button></div>}</Td>
            </tr>
          ))}
        </Table>
        <Pagination page={feesP.page} pages={feesP.pages} total={feesP.total} pageSize={feesP.pageSize} onPage={feesP.setPage} onPageSize={feesP.setPageSize} loading={feesP.loading} />
        </>
      )}

      {tab === "rules" && (
        <div className="grid gap-3 md:grid-cols-2">
          {rules.map((r) => (
            <Card key={r.id}>
              <div className="flex items-center justify-between"><p className="font-bold">{pretty(r.type)}</p>
                {isAdmin && <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={r.isActive} onChange={(e) => saveRule(r, { isActive: e.target.checked })} /> Active</label>}
              </div>
              <p className="mb-3 text-sm text-gray-600">{r.description}</p>
              {r.type === "BONUS" ? <p className="text-xs text-gray-500">Added manually with “Add bonus / fee”.</p> : r.type === "DELIVERY_FEE" ? (
                <RuleInput label="Fixed amount per delivery (₹)" value={r.fixedAmount} disabled={!isAdmin} onSave={(v) => saveRule(r, { fixedAmount: v })} />
              ) : (
                <RuleInput label={`Rate % of eligible net sales${r.type === "REFERRAL" ? " (max 2%)" : ""}`} value={r.ratePercent} max={r.type === "REFERRAL" ? 2 : 20} disabled={!isAdmin} onSave={(v) => saveRule(r, { ratePercent: v })} />
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!payDone} onClose={() => setPayDone(null)} title={`Pay ${inr(payDone?.amount)} to ${payDone?.user.name}`}>
        <p className="mb-3 text-sm">Send the money to UPI ID <b className="font-mono">{payDone?.upiId}</b>, then enter the transaction reference.</p>
        <Field label="UPI / bank reference"><Input value={ref} onChange={(e) => setRef(e.target.value)} /></Field>
        <Button className="mt-3 w-full" disabled={ref.length < 4} onClick={() => run(async () => { await api(`/commissions/payouts/${payDone!.id}`, { method: "PATCH", body: { status: "PAID", reference: ref } }); setPayDone(null); }, "Payout marked paid")}>Confirm paid</Button>
      </Modal>

      <Modal open={manual} onClose={() => setManual(false)} title="Add bonus or approved fee">
        <div className="space-y-3">
          <Field label="Member"><Select value={m.userId} onChange={(e) => setM({ ...m, userId: e.target.value })}><option value="">Select…</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name} – {pretty(p.role)}</option>)}</Select></Field>
          <Field label="Type"><Select value={m.type} onChange={(e) => setM({ ...m, type: e.target.value })}><option value="BONUS">Performance bonus</option><option value="SERVICE_FEE">Village service fee</option><option value="MANAGEMENT_FEE">Mandal management fee</option></Select></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Amount (₹)"><Input type="number" min={1} value={m.amount} onChange={(e) => setM({ ...m, amount: e.target.value })} /></Field>
            <Field label="Period"><Input type="month" value={m.period} onChange={(e) => setM({ ...m, period: e.target.value })} /></Field>
          </div>
          <Field label="Note"><Input value={m.note} onChange={(e) => setM({ ...m, note: e.target.value })} /></Field>
          <Button className="w-full" disabled={!m.userId || !m.amount || !m.note} onClick={() => run(async () => { await api("/commissions/ledger/manual", { body: { ...m, amount: Number(m.amount) } }); setManual(false); }, "Added – approve it in the ledger / fees tab")}>Add</Button>
        </div>
      </Modal>
    </div>
  );
}

function RuleInput({ label, value, onSave, max, disabled }: { label: string; value?: string | null; onSave: (v: number | null) => void; max?: number; disabled?: boolean }) {
  const [v, setV] = useState(value ? String(Number(value)) : "");
  return (
    <div className="flex items-end gap-2">
      <Field label={label}><Input type="number" step="0.01" min={0} max={max} value={v} onChange={(e) => setV(e.target.value)} disabled={disabled} /></Field>
      {!disabled && <Button size="sm" variant="secondary" onClick={() => onSave(v === "" ? null : Number(v))}>Save</Button>}
    </div>
  );
}
