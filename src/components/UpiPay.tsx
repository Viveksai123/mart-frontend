"use client";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { Copy, ImagePlus, Smartphone, X } from "lucide-react";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";
import { compressImage } from "@/lib/image";
import { useLang } from "@/lib/i18n";
import type { Settings } from "@/lib/types";
import { Button, Card, Field, Input, useToast } from "./ui";

/**
 * Pay-first UPI panel: QR with the exact amount → customer pays → sends UTR + screenshot.
 * Used at checkout (creates the payment request) and on the order page (re-send after rejection).
 */
export function UpiPay({ amount, reference, submitLabel, onSubmit }: {
  amount: number | string;
  reference: string;
  submitLabel?: string;
  onSubmit: (p: { utr: string; screenshot: string }) => Promise<void>;
}) {
  const { t, L } = useLang();
  const toast = useToast();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [utr, setUtr] = useState("");
  const [shot, setShot] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Settings>("/settings/public").then(setSettings).catch(() => {});
  }, []);

  if (!settings) return null;
  const amt = Number(amount).toFixed(2);
  const useUploaded = settings.upi_qr_mode === "uploaded" && !!settings.upi_qr_image;
  const upiUrl = `upi://pay?pa=${encodeURIComponent(settings.upi_id)}&pn=${encodeURIComponent(settings.upi_payee_name)}&am=${amt}&cu=INR&tn=${encodeURIComponent(reference)}`;

  const pick = async (f?: File) => {
    if (!f) return;
    setReading(true);
    try { setShot(await compressImage(f)); } catch (e) { toast((e as Error).message, "error"); }
    setReading(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shot) return toast(L("Please attach the payment screenshot", "చెల్లింపు స్క్రీన్‌షాట్ జత చేయండి"), "error");
    setBusy(true);
    try { await onSubmit({ utr: utr.trim(), screenshot: shot }); } catch (err) { toast((err as Error).message, "error"); }
    setBusy(false);
  };

  return (
    <Card className="border-sun-300 bg-sun-100/40">
      <h3 className="mb-1 text-lg font-semibold tracking-tight text-gray-900">{L("Step 1 · Pay", "దశ 1 · చెల్లించండి")} {inr(amount)} {L("by UPI", "UPI ద్వారా")}</h3>
      <p className="mb-4 text-sm text-gray-600">{t("scanToPay")}</p>
      {useUploaded && (
        <p className="mb-4 rounded-xl bg-white px-4 py-3 text-center text-sm">
          {L("Enter amount", "మొత్తం")} <b className="text-xl text-brand-800">{inr(amount)}</b> {L("and add note", "నోట్")} <b className="font-mono">{reference}</b>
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
              <button type="button" onClick={() => { navigator.clipboard.writeText(settings.upi_id); toast("UPI ID copied"); }} className="rounded-lg p-1.5 hover:bg-gray-100" aria-label="Copy UPI ID">
                <Copy className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-gray-500">{L("Name", "పేరు")}: {settings.upi_payee_name} · {L("Note", "నోట్")}: {reference}</p>
          </div>
          <a href={upiUrl} className="flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 font-semibold text-white sm:hidden">
            <Smartphone className="h-4 w-4" /> {L("Open UPI app", "UPI యాప్ తెరవండి")}
          </a>
        </div>
      </div>

      <form onSubmit={submit} className="mt-5 space-y-3 border-t border-sun-300/60 pt-4">
        <h4 className="font-semibold text-gray-900">{L("Step 2 · Send payment proof to our team", "దశ 2 · చెల్లింపు రుజువు పంపండి")}</h4>
        <Field label={L("UPI reference (UTR) number", "UPI రిఫరెన్స్ (UTR) నంబర్")} hint={t("enterUtr")}>
          <Input value={utr} onChange={(e) => setUtr(e.target.value.replace(/\s/g, ""))} placeholder="e.g. 412345678901" inputMode="numeric" required minLength={8} maxLength={30} />
        </Field>
        <div>
          <p className="mb-1 text-sm font-medium text-gray-800">{L("Payment screenshot", "చెల్లింపు స్క్రీన్‌షాట్")}</p>
          {shot ? (
            <div className="relative inline-block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shot} alt="Payment screenshot preview" className="max-h-56 rounded-lg border border-gray-200 bg-white object-contain" />
              <button type="button" onClick={() => setShot(null)} className="absolute right-1 top-1 rounded-full bg-gray-900/70 p-1 text-white hover:bg-gray-900" aria-label="Remove screenshot"><X className="h-3.5 w-3.5" /></button>
            </div>
          ) : (
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 bg-white px-4 py-6 text-sm text-gray-600 hover:border-brand-500">
              <ImagePlus className="h-5 w-5" /> {reading ? L("Reading…", "చదువుతోంది…") : L("Choose screenshot from your phone", "ఫోన్ నుండి స్క్రీన్‌షాట్ ఎంచుకోండి")}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
            </label>
          )}
          <p className="mt-1 text-xs text-gray-500">{L("It must show the amount, date and UTR. Only our accounts team can see it.", "మొత్తం, తేదీ, UTR కనిపించాలి. మా అకౌంట్స్ బృందం మాత్రమే చూడగలదు.")}</p>
        </div>
        <Button type="submit" loading={busy} disabled={reading} className="w-full">{submitLabel ?? L("Send for approval", "ఆమోదానికి పంపండి")}</Button>
      </form>
    </Card>
  );
}
