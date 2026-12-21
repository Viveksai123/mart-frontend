"use client";
import { useEffect, useState } from "react";
import { Gift, MessageSquare } from "lucide-react";
import { ReferralCard } from "@/components/ReferralCard";
import { RequireAuth } from "@/components/RequireAuth";
import { StatusBadge } from "@/components/StatusBadge";
import { Button, Card, Field, Input, Modal, Select, Textarea, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { date, pretty } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import type { User, Village } from "@/lib/types";

interface Complaint { id: string; subject: string; message: string; status: string; response?: string | null; createdAt: string; order?: { orderNo: string } | null }

function AccountInner() {
  const { user, setUser } = useAuth();
  const { t } = useLang();
  const toast = useToast();
  const [villages, setVillages] = useState<Village[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [form, setForm] = useState({ name: user!.name, phone: user!.phone ?? "", addressLine: user!.addressLine ?? "", pincode: user!.pincode ?? "", villageId: user!.villageId ?? "" });
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [c, setC] = useState({ subject: "", message: "" });

  useEffect(() => {
    api<Village[]>("/locations/villages").then(setVillages).catch(() => {});
    api<Complaint[]>("/complaints/mine").then(setComplaints).catch(() => {});
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = Object.fromEntries(Object.entries(form).filter(([, v]) => v !== ""));
      setUser(await api<User>("/auth/me", { method: "PATCH", body }));
      toast("Profile saved");
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const complain = async () => {
    try {
      await api("/complaints", { body: c });
      toast("Complaint submitted");
      setOpen(false);
      setC({ subject: "", message: "" });
      setComplaints(await api<Complaint[]>("/complaints/mine"));
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-900">{t("account")}</h1>
        <p className="text-sm text-gray-600">{user!.email} · {pretty(user!.role)}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <ReferralCard code={user!.referralCode} />
        <Card className="flex flex-col justify-center">
          <Gift className="h-8 w-8 text-sun-500" />
          <p className="mt-2 text-sm text-gray-600">{t("loyaltyPoints")}</p>
          <p className="text-3xl font-extrabold text-brand-800">{user!.loyaltyPoints}</p>
          <p className="mt-1 text-xs text-gray-500">Earn points on every delivered order. Use them at checkout (1 point = ₹1).</p>
        </Card>
      </div>

      <Card>
        <h2 className="mb-3 font-bold">Profile & address</h2>
        <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
          <Field label={t("name")}><Input value={form.name} onChange={set("name")} required /></Field>
          <Field label={t("phone")}><Input value={form.phone} onChange={set("phone")} pattern="[6-9][0-9]{9}" maxLength={10} inputMode="numeric" /></Field>
          <div className="sm:col-span-2"><Field label="Address"><Input value={form.addressLine} onChange={set("addressLine")} /></Field></div>
          <Field label={t("village")}>
            <Select value={form.villageId} onChange={set("villageId")}>
              <option value="">Select village</option>
              {villages.map((v) => <option key={v.id} value={v.id}>{v.name} – {v.mandal?.name}</option>)}
            </Select>
          </Field>
          <Field label={t("pincode")}><Input value={form.pincode} onChange={set("pincode")} pattern="[0-9]{6}" maxLength={6} inputMode="numeric" /></Field>
          <div className="sm:col-span-2"><Button type="submit" loading={busy}>Save</Button></div>
        </form>
      </Card>

      <Card id="support">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-bold"><MessageSquare className="h-5 w-5" /> Complaints & support</h2>
          <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>New complaint</Button>
        </div>
        {complaints.length === 0 ? <p className="text-sm text-gray-500">No complaints. For order issues, open the order and use “Report a problem”.</p> : (
          <ul className="divide-y divide-gray-100 text-sm">
            {complaints.map((x) => (
              <li key={x.id} className="py-3">
                <div className="flex items-center gap-2"><StatusBadge status={x.status} /><b>{x.subject}</b><span className="ml-auto text-xs text-gray-500">{date(x.createdAt)}</span></div>
                <p className="mt-1 text-gray-700">{x.message}</p>
                {x.response && <p className="mt-1 rounded-lg bg-brand-50 p-2 text-brand-900">Reply: {x.response}</p>}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="New complaint">
        <div className="space-y-3">
          <Field label="Subject"><Input value={c.subject} onChange={(e) => setC({ ...c, subject: e.target.value })} /></Field>
          <Field label="Details"><Textarea value={c.message} onChange={(e) => setC({ ...c, message: e.target.value })} rows={4} /></Field>
          <Button className="w-full" onClick={complain} disabled={c.subject.length < 3 || c.message.length < 5}>Submit</Button>
        </div>
      </Modal>
    </div>
  );
}

export default function AccountPage() {
  return <RequireAuth><AccountInner /></RequireAuth>;
}
