"use client";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState } from "react";
import { ImageUp, QrCode, Trash2 } from "lucide-react";
import { Button, Card, cx, Field, Input, PageHeader, Spinner, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import type { Settings } from "@/lib/types";

type F = { key: string; label: string; hint?: string; type?: string };
type Toggle = { key: string; label: string; hint: string; warn?: string };
const SECTIONS: { title: string; sub?: string; fields: F[]; toggles?: Toggle[] }[] = [
  {
    title: "Order window",
    sub: "Business plan: take orders Fri, Sat & Sun for the first 2–3 months. Customers see this on the home page, cart and checkout.",
    fields: [
      { key: "order_days", label: "Order days", hint: "Numbers separated by commas: 0 = Sun, 1 = Mon … 5 = Fri, 6 = Sat. Fri–Sun = 5,6,0" },
      { key: "order_cutoff_time", label: "Cutoff time on the last day (24-hour, IST)", hint: "e.g. 21:00" },
      { key: "next_delivery_note", label: "Delivery note shown to customers", hint: "e.g. Delivery on Tuesday & Wednesday" },
    ],
    toggles: [{ key: "order_window_enforced", label: "Only accept orders inside the window", hint: "Turn off to accept orders every day. Super admin can always order." }],
  },
  {
    title: "Delivery",
    sub: "Confirmed so far: ₹60 doorstep fee, free doorstep delivery at ₹2,399 or more. Other fees are still to be decided.",
    fields: [
      { key: "delivery_fee", label: "Doorstep delivery fee (₹)", type: "number" },
      { key: "free_delivery_above", label: "Free doorstep delivery from (₹)", type: "number" },
      { key: "pickup_fee", label: "Collection point / shop pickup fee (₹)", type: "number" },
    ],
    toggles: [
      { key: "collection_enabled", label: "Offer village collection point", hint: "Customer collects from the village distribution point" },
      { key: "shop_pickup_enabled", label: "Offer local shop pickup", hint: "Customer collects from a partner shop" },
      { key: "delivery_zones_only", label: "Deliver only inside drawn zones", hint: "Orders are accepted only from locations inside an active zone (Admin → Zones). Turn off only for testing." },
    ],
  },
  {
    title: "Payments & shopping credits",
    sub: "Plan: manually verified UPI only at launch. Credits are redeemable on future orders, never paid as cash.",
    fields: [
      { key: "loyalty_points_per_100", label: "Credits earned per ₹100 delivered", type: "number" },
      { key: "loyalty_point_value", label: "Value of 1 credit (₹)", type: "number" },
      { key: "loyalty_max_redeem_percent", label: "Max % of an order payable by credits", type: "number" },
    ],
    toggles: [{ key: "cod_enabled", label: "Allow Cash on Delivery", hint: "Off = customers pay by UPI QR only (as in the plan)" }],
  },
  {
    title: "Membership & referrals",
    sub: "The plan keeps the compulsory kit and multi-level referral rewards OFF until a direct-selling lawyer approves them. Invite codes and “Referred by” still work.",
    fields: [{ key: "welcome_kit_sku", label: "Welcome kit product SKU", hint: "Create the ₹2,000 kit as a product, then put its SKU here to show an “Add kit” button on the home page" }],
    toggles: [
      { key: "welcome_kit_required", label: "Kit required to join", hint: "Not enforced yet – keep OFF until legal review", warn: "Legal review required before turning this on." },
      { key: "referral_rewards_enabled", label: "Pay referral commissions", hint: "Creates REFERRAL ledger entries on delivered orders", warn: "The business plan says do not activate until counsel approves a compliant structure." },
    ],
  },
  {
    title: "Seller details (shown in footer)",
    sub: "Consumer-protection rules require seller identity, contact and grievance details.",
    fields: [
      { key: "seller_name", label: "Registered seller / business name" },
      { key: "store_address", label: "Store / warehouse address" },
      { key: "support_phone", label: "Support phone" },
      { key: "support_email", label: "Support / grievance email" },
      { key: "fssai_number", label: "FSSAI licence / registration no." },
    ],
  },
];
const ALL_KEYS = SECTIONS.flatMap((x) => [...x.fields.map((f) => f.key), ...(x.toggles ?? []).map((t) => t.key)]);

/** Resize the uploaded QR so it stays small (QR codes stay sharp as PNG) */
function toDataUrl(file: File, max = 700): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL("image/png"));
    };
    img.onerror = () => reject(new Error("Could not read this image"));
    img.src = URL.createObjectURL(file);
  });
}

export default function SettingsPage() {
  const toast = useToast();
  const [s, setS] = useState<Settings | null>(null);
  const [busy, setBusy] = useState<"upi" | "other" | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { api<Settings>("/settings/public").then(setS); }, []);
  if (!s) return <Spinner />;

  const save = async (keys: string[], which: "upi" | "other", msg = "Settings saved") => {
    setBusy(which);
    try {
      const body = Object.fromEntries(keys.map((k) => [k, s[k] ?? ""]));
      setS(await api<Settings>("/settings", { method: "PUT", body }));
      toast(msg);
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setBusy(null);
    }
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast("Please choose an image file (PNG / JPG)", "error");
    if (file.size > 8 * 1024 * 1024) return toast("Image is too large (max 8 MB)", "error");
    try {
      const dataUrl = await toDataUrl(file);
      setS({ ...s, upi_qr_image: dataUrl, upi_qr_mode: "uploaded" });
      toast("QR loaded – click “Save UPI settings” to publish it");
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };

  const hasImage = !!s.upi_qr_image;
  const mode = s.upi_qr_mode === "uploaded" && hasImage ? "uploaded" : "generated";
  const testUrl = `upi://pay?pa=${encodeURIComponent(s.upi_id)}&pn=${encodeURIComponent(s.upi_payee_name)}&am=1.00&cu=INR&tn=TEST`;

  return (
    <div className="space-y-5">
      <PageHeader title="Settings" />

      <Card>
        <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold"><QrCode className="h-5 w-5 text-brand-600" /> UPI payment</h2>
        <p className="mb-4 text-sm text-gray-600">Customers see this QR at checkout. After paying they enter the UPI reference (UTR), and you verify it in Orders & Payments.</p>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-3">
            <Field label="UPI ID" hint="e.g. familymart@okaxis – also used for the “Open UPI app” button on phones">
              <Input value={s.upi_id ?? ""} onChange={(e) => setS({ ...s, upi_id: e.target.value })} placeholder="name@bank" />
            </Field>
            <Field label="Payee name (as shown in UPI apps)">
              <Input value={s.upi_payee_name ?? ""} onChange={(e) => setS({ ...s, upi_payee_name: e.target.value })} />
            </Field>

            <div>
              <p className="mb-1 text-sm font-medium text-gray-700">Your QR code image</p>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onFile} />
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}><ImageUp className="h-4 w-4" /> {hasImage ? "Replace QR image" : "Upload QR image"}</Button>
                {hasImage && (
                  <Button type="button" variant="ghost" onClick={() => setS({ ...s, upi_qr_image: "", upi_qr_mode: "generated" })}><Trash2 className="h-4 w-4" /> Remove</Button>
                )}
              </div>
              <p className="mt-1 text-xs text-gray-500">Use the QR from PhonePe / Google Pay / Paytm Business or your bank. A screenshot works – crop it to just the QR if you can.</p>
            </div>

            <fieldset>
              <legend className="mb-1 text-sm font-medium text-gray-700">Which QR should customers see?</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {([
                  ["generated", "Auto QR from UPI ID", "Amount is filled in automatically (recommended)"],
                  ["uploaded", "My uploaded QR", "Customer types the amount shown on screen"],
                ] as const).map(([val, title, sub]) => (
                  <label key={val} className={cx("cursor-pointer rounded-xl border-2 p-3 text-sm", mode === val ? "border-brand-600 bg-brand-50" : "border-gray-200", val === "uploaded" && !hasImage && "cursor-not-allowed opacity-50")}>
                    <input type="radio" name="qrmode" className="sr-only" checked={mode === val} disabled={val === "uploaded" && !hasImage} onChange={() => setS({ ...s, upi_qr_mode: val })} />
                    <span className="block font-semibold">{title}</span>
                    <span className="text-xs text-gray-600">{sub}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <Button loading={busy === "upi"} onClick={() => save(["upi_id", "upi_payee_name", "upi_qr_image", "upi_qr_mode"], "upi", "UPI settings saved")}>Save UPI settings</Button>
          </div>

          <div className="flex flex-col items-center rounded-xl bg-gray-50 p-4 text-center">
            <p className="mb-2 text-sm font-semibold">Customer will see:</p>
            <div className="rounded-xl bg-white p-3 shadow">
              {mode === "uploaded" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.upi_qr_image} alt="Uploaded UPI QR" className="h-56 w-56 object-contain" />
              ) : (
                <QRCodeSVG value={testUrl} size={224} marginSize={1} />
              )}
            </div>
            <p className="mt-2 text-sm font-medium">{s.upi_payee_name} · <span className="font-mono">{s.upi_id}</span></p>
            <p className="mt-1 max-w-xs text-xs text-gray-500">
              {mode === "uploaded"
                ? "Scan with your phone to check it opens your account. Customers must type the amount."
                : "Preview is a ₹1 test – scan it with your phone to confirm the UPI ID is correct before going live."}
            </p>
          </div>
        </div>
      </Card>

      {SECTIONS.map((sec) => (
        <Card key={sec.title}>
          <h2 className="text-lg font-semibold">{sec.title}</h2>
          {sec.sub && <p className="mb-3 text-sm text-gray-600">{sec.sub}</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            {sec.fields.map((f) => (
              <Field key={f.key} label={f.label} hint={f.hint}>
                <Input type={f.type ?? "text"} step="any" value={s[f.key] ?? ""} onChange={(e) => setS({ ...s, [f.key]: e.target.value })} />
              </Field>
            ))}
            {sec.toggles?.map((tg) => (
              <label key={tg.key} className={cx("flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm sm:col-span-2", s[tg.key] === "true" && tg.warn ? "border-clay bg-orange-50" : "border-gray-200")}>
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-600" checked={s[tg.key] === "true"}
                  onChange={(e) => {
                    if (e.target.checked && tg.warn && !confirm(`${tg.warn}\n\nTurn it on anyway?`)) return;
                    setS({ ...s, [tg.key]: e.target.checked ? "true" : "false" });
                  }} />
                <span><b className="block">{tg.label}</b><span className="text-xs text-gray-600">{tg.hint}</span>
                  {s[tg.key] === "true" && tg.warn && <span className="mt-1 block text-xs font-medium text-amber-700">Warning: {tg.warn}</span>}</span>
              </label>
            ))}
          </div>
        </Card>
      ))}
      <div className="sticky bottom-20 z-10 md:bottom-4">
        <Button size="lg" loading={busy === "other"} className="w-full shadow-lg" onClick={() => save(ALL_KEYS, "other")}>Save all settings</Button>
      </div>
    </div>
  );
}
