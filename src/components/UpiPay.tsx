"use client";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { Copy, Smartphone } from "lucide-react";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import type { Order, Settings } from "@/lib/types";
import { Button, Card, Field, Input, useToast } from "./ui";

/** UPI QR (amount pre-filled) + UTR submission so accounts can verify the payment */
export function UpiPay({ order, onPaid }: { order: Order; onPaid: (o: Order) => void }) {
  const { t } = useLang();
  const toast = useToast();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [utr, setUtr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Settings>("/settings/public").then(setSettings).catch(() => {});
  }, []);

  if (!settings) return null;
  const amount = Number(order.total).toFixed(2);
  const useUploaded = settings.upi_qr_mode === "uploaded" && !!settings.upi_qr_image;
  const upiUrl = `upi://pay?pa=${encodeURIComponent(settings.upi_id)}&pn=${encodeURIComponent(settings.upi_payee_name)}&am=${amount}&cu=INR&tn=${encodeURIComponent(order.orderNo)}`;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const o = await api<Order>(`/orders/${order.id}/payment`, { body: { utr: utr.trim() } });
      toast("Payment reference submitted. We will verify it shortly.");
      onPaid(o);
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="border-sun-300 bg-sun-100/40">
      <h3 className="mb-1 text-lg font-semibold tracking-tight text-gray-900">Pay {inr(order.total)} by UPI</h3>
      <p className="mb-4 text-sm text-gray-600">{t("scanToPay")}</p>
      {useUploaded && (
        <p className="mb-4 rounded-xl bg-white px-4 py-3 text-center text-sm">
          Enter amount <b className="text-xl text-brand-800">{inr(order.total)}</b> in your UPI app and add note <b className="font-mono">{order.orderNo}</b>
        </p>
      )}
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        <div className="rounded-xl bg-white p-3 shadow-sm">
          {useUploaded ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.upi_qr_image} alt={`UPI QR code for ${settings.upi_payee_name}`} className="h-[200px] w-[200px] object-contain" />
          ) : (
            <QRCodeSVG value={upiUrl} size={200} level="M" marginSize={1} />
          )}
        </div>
        <div className="w-full flex-1 space-y-3 text-sm">
          <div className="rounded-xl bg-white p-3">
            <p className="text-xs text-gray-500">UPI ID</p>
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono font-semibold">{settings.upi_id}</p>
              <button onClick={() => { navigator.clipboard.writeText(settings.upi_id); toast("UPI ID copied"); }} className="rounded-lg p-1.5 hover:bg-gray-100" aria-label="Copy UPI ID">
                <Copy className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-gray-500">Name: {settings.upi_payee_name} · Note: {order.orderNo}</p>
          </div>
          <a href={upiUrl} className="flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 font-semibold text-white sm:hidden">
            <Smartphone className="h-4 w-4" /> Open UPI app
          </a>
          <form onSubmit={submit} className="space-y-2">
            <Field label="UPI reference (UTR) number" hint={t("enterUtr")}>
              <Input value={utr} onChange={(e) => setUtr(e.target.value.replace(/\s/g, ""))} placeholder="e.g. 412345678901" inputMode="numeric" required minLength={8} maxLength={30} />
            </Field>
            <Button type="submit" loading={busy} className="w-full">{t("submit")}</Button>
          </form>
        </div>
      </div>
    </Card>
  );
}
