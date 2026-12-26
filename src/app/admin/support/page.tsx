"use client";
import { useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { Button, cx, Field, Input, Modal, PageHeader, Pagination, SearchBox, Select, Table, Td, Textarea, useToast } from "@/components/ui";
import { useDebounced, usePaged } from "@/lib/paging";
import { api } from "@/lib/api";
import { can, useAuth } from "@/lib/auth";
import { date, inr, pretty } from "@/lib/format";

interface Ret { id: string; reason: string; status: string; refundAmount?: string | null; adminNote?: string | null; createdAt: string; order: { orderNo: string; total: string; paymentMethod: string }; user: { name: string; phone?: string | null } }
interface Comp { id: string; subject: string; message: string; status: string; response?: string | null; createdAt: string; order?: { orderNo: string } | null; user: { name: string; phone?: string | null; email: string } }

export default function Support() {
  const { user } = useAuth();
  const toast = useToast();
  const canReturns = can(user?.role, "WAREHOUSE_MANAGER", "ACCOUNTS_MANAGER");
  const [tab, setTab] = useState<"complaints" | "returns">("complaints");
  const [q, setQ] = useState("");
  const [cStatus, setCStatus] = useState("");
  const [rStatus, setRStatus] = useState("");
  const dq = useDebounced(q).trim();
  const compsP = usePaged<Comp>("/complaints", { q: dq, status: cStatus }, { enabled: tab === "complaints" });
  const retsP = usePaged<Ret>("/returns", { q: dq, status: rStatus }, { enabled: tab === "returns" && canReturns });
  const openComps = usePaged<Comp>("/complaints", { status: "OPEN" }, { pageSize: 5 });
  const openRets = usePaged<Ret>("/returns", { status: "REQUESTED" }, { pageSize: 5, enabled: canReturns });
  const comps = compsP.items ?? [];
  const rets = retsP.items ?? [];
  const [r, setR] = useState<Ret | null>(null);
  const [rf, setRf] = useState({ status: "APPROVED", refundAmount: "", adminNote: "" });
  const [c, setC] = useState<Comp | null>(null);
  const [cf, setCf] = useState({ status: "RESOLVED", response: "" });

  const load = () => { compsP.reload(); retsP.reload(); openComps.reload(); openRets.reload(); };

  const run = async (fn: () => Promise<unknown>, msg: string) => {
    try { await fn(); toast(msg); load(); } catch (e) { toast((e as Error).message, "error"); }
  };

  return (
    <div>
      <PageHeader title="Returns & Complaints" />
      <div className="mb-4 flex gap-2">
        <button onClick={() => setTab("complaints")} className={cx("rounded-lg border px-4 py-1.5 text-sm font-medium", tab === "complaints" ? "border-brand-800 bg-brand-800 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-gray-300")}>Complaints{openComps.total ? ` (${openComps.total} open)` : ""}</button>
        {canReturns && <button onClick={() => setTab("returns")} className={cx("rounded-lg border px-4 py-1.5 text-sm font-medium", tab === "returns" ? "border-brand-800 bg-brand-800 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-gray-300")}>Returns & refunds{openRets.total ? ` (${openRets.total} new)` : ""}</button>}
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        <SearchBox value={q} onChange={setQ} placeholder={tab === "complaints" ? "Subject, message, order no, customer or phone" : "Order no, customer, phone or reason"} />
        {tab === "complaints" ? (
          <Select value={cStatus} onChange={(e) => setCStatus(e.target.value)} className="w-auto" aria-label="Status">
            <option value="">All statuses</option>{["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((x) => <option key={x} value={x}>{pretty(x)}</option>)}
          </Select>
        ) : (
          <Select value={rStatus} onChange={(e) => setRStatus(e.target.value)} className="w-auto" aria-label="Status">
            <option value="">All statuses</option>{["REQUESTED", "APPROVED", "REJECTED", "REFUNDED"].map((x) => <option key={x} value={x}>{pretty(x)}</option>)}
          </Select>
        )}
      </div>

      {tab === "complaints" && (
        <>
        <Table head={["Date", "Customer", "Subject", "Message", "Status", ""]} empty={!comps.length}>
          {comps.map((x) => (
            <tr key={x.id}>
              <Td>{date(x.createdAt)}</Td><Td>{x.user.name}<p className="text-xs text-gray-500">{x.user.phone ?? x.user.email}</p></Td>
              <Td className="font-medium">{x.subject}{x.order && <p className="font-mono text-xs text-gray-500">{x.order.orderNo}</p>}</Td>
              <Td className="max-w-xs text-xs">{x.message}{x.response && <p className="mt-1 text-brand-700">↳ {x.response}</p>}</Td>
              <Td><StatusBadge status={x.status} /></Td>
              <Td>{x.status !== "CLOSED" && <Button size="sm" variant="secondary" onClick={() => { setC(x); setCf({ status: "RESOLVED", response: x.response ?? "" }); }}>Respond</Button>}</Td>
            </tr>
          ))}
        </Table>
        <Pagination page={compsP.page} pages={compsP.pages} total={compsP.total} pageSize={compsP.pageSize} onPage={compsP.setPage} onPageSize={compsP.setPageSize} loading={compsP.loading} />
        </>
      )}

      {tab === "returns" && (
        <>
        <Table head={["Date", "Order", "Customer", "Reason", "Refund", "Status", ""]} empty={!rets.length}>
          {rets.map((x) => (
            <tr key={x.id}>
              <Td>{date(x.createdAt)}</Td><Td className="font-mono text-xs">{x.order.orderNo}<p className="font-sans">{inr(x.order.total)} · {x.order.paymentMethod}</p></Td>
              <Td>{x.user.name}<p className="text-xs text-gray-500">{x.user.phone}</p></Td><Td className="max-w-xs text-xs">{x.reason}</Td>
              <Td>{x.refundAmount ? inr(x.refundAmount) : "—"}</Td><Td><StatusBadge status={x.status} /></Td>
              <Td>{["REQUESTED", "APPROVED"].includes(x.status) && <Button size="sm" variant="secondary" onClick={() => { setR(x); setRf({ status: x.status === "REQUESTED" ? "APPROVED" : "REFUNDED", refundAmount: String(Number(x.order.total)), adminNote: "" }); }}>Process</Button>}</Td>
            </tr>
          ))}
        </Table>
        <Pagination page={retsP.page} pages={retsP.pages} total={retsP.total} pageSize={retsP.pageSize} onPage={retsP.setPage} onPageSize={retsP.setPageSize} loading={retsP.loading} />
        </>
      )}

      <Modal open={!!c} onClose={() => setC(null)} title={c?.subject ?? ""}>
        <p className="mb-3 rounded-xl bg-gray-50 p-3 text-sm">{c?.message}</p>
        <div className="space-y-3">
          <Field label="Status"><Select value={cf.status} onChange={(e) => setCf({ ...cf, status: e.target.value })}><option value="IN_PROGRESS">In progress</option><option value="RESOLVED">Resolved</option><option value="CLOSED">Closed</option></Select></Field>
          <Field label="Reply to customer"><Textarea value={cf.response} onChange={(e) => setCf({ ...cf, response: e.target.value })} /></Field>
          <Button className="w-full" onClick={() => run(async () => { await api(`/complaints/${c!.id}`, { method: "PATCH", body: cf }); setC(null); }, "Complaint updated")}>Save</Button>
        </div>
      </Modal>

      <Modal open={!!r} onClose={() => setR(null)} title={`Return – ${r?.order.orderNo ?? ""}`}>
        <p className="mb-3 rounded-xl bg-gray-50 p-3 text-sm">{r?.reason}</p>
        <div className="space-y-3">
          <Field label="Decision" hint="Approve = accept goods back into stock. Refunded = money returned; order marked returned and commissions reversed.">
            <Select value={rf.status} onChange={(e) => setRf({ ...rf, status: e.target.value })}>
              {r?.status === "REQUESTED" && <option value="APPROVED">Approve (take goods back)</option>}
              <option value="REFUNDED">Refunded</option>
              <option value="REJECTED">Reject</option>
            </Select>
          </Field>
          {rf.status === "REFUNDED" && <Field label="Refund amount (₹)"><Input type="number" step="0.01" value={rf.refundAmount} onChange={(e) => setRf({ ...rf, refundAmount: e.target.value })} /></Field>}
          <Field label="Note"><Input value={rf.adminNote} onChange={(e) => setRf({ ...rf, adminNote: e.target.value })} /></Field>
          <Button className="w-full" onClick={() => run(async () => {
            await api(`/returns/${r!.id}`, { method: "PATCH", body: { status: rf.status, adminNote: rf.adminNote || undefined, refundAmount: rf.status === "REFUNDED" && rf.refundAmount ? Number(rf.refundAmount) : undefined } });
            setR(null);
          }, "Return updated")}>Save</Button>
        </div>
      </Modal>
    </div>
  );
}
