"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Banknote, QrCode } from "lucide-react";
import { RequireAuth } from "@/components/RequireAuth";
import { Button, Card, cx, Field, Input, Select, Textarea, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { inr } from "@/lib/format";
import { useLang, useLocalName } from "@/lib/i18n";
import type { Order, Settings, Village } from "@/lib/types";

function CheckoutInner() {
  const { user } = useAuth();
  const { lines, subtotal, context, clear, unitPrice } = useCart();
  const { t } = useLang();
  const ln = useLocalName();
  const toast = useToast();
  const router = useRouter();
  const forOther = !!context.customerId;

  const [settings, setSettings] = useState<Settings | null>(null);
  const [villages, setVillages] = useState<Village[]>([]);
  const [form, setForm] = useState({
    customerName: forOther ? context.customerName ?? "" : user?.name ?? "",
    phone: forOther ? "" : user?.phone ?? "",
    addressLine: forOther ? "" : user?.addressLine ?? "",
    pincode: forOther ? "" : user?.pincode ?? "",
    villageId: forOther ? "" : user?.villageId ?? "",
    notes: "",
  });
  const [method, setMethod] = useState<"UPI" | "COD">("UPI");
  const [coupon, setCoupon] = useState("");
  const [couponApplied, setCouponApplied] = useState<{ code: string; discount: number } | null>(null);
  const [usePoints, setUsePoints] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Settings>("/settings/public").then(setSettings).catch(() => {});
    api<Village[]>("/locations/villages").then(setVillages).catch(() => {});
  }, []);

  useEffect(() => {
    if (lines.length === 0 && !busy) router.replace("/cart");
  }, [lines.length, busy, router]);

  if (!settings) return null;
  const couponDiscount = couponApplied?.discount ?? 0;
  const maxPoints = Math.floor(((subtotal - couponDiscount) * Number(settings.loyalty_max_redeem_percent)) / 100 / Number(settings.loyalty_point_value || 1));
  const points = !forOther && usePoints ? Math.min(user?.loyaltyPoints ?? 0, maxPoints) : 0;
  const pointsDiscount = points * Number(settings.loyalty_point_value);
  const afterDiscount = subtotal - couponDiscount - pointsDiscount;
  const deliveryFee = context.groupOrderId || afterDiscount >= Number(settings.free_delivery_above) ? 0 : Number(settings.delivery_fee);
  const total = afterDiscount + deliveryFee;

  const applyCoupon = async () => {
    try {
      const r = await api<{ code: string; discount: number }>("/coupons/validate", { body: { code: coupon, subtotal } });
      setCouponApplied(r);
      toast(`Coupon applied: ${inr(r.discount)} off`);
    } catch (e) {
      setCouponApplied(null);
      toast((e as Error).message, "error");
    }
  };

  const place = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const order = await api<Order>("/orders", {
        body: {
          items: lines.map((l) => ({ productId: l.product.id, qty: l.qty })),
          paymentMethod: method,
          ...form,
          pincode: form.pincode || undefined,
          villageId: form.villageId || undefined,
          notes: form.notes || undefined,
          couponCode: couponApplied?.code,
          pointsToUse: points || undefined,
          customerId: context.customerId,
          groupOrderId: context.groupOrderId,
        },
      });
      clear();
      toast(t("orderPlaced"));
      router.replace(`/orders/${order.id}`);
    } catch (err) {
      toast((err as Error).message, "error");
      setBusy(false);
    }
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <form onSubmit={place} className="mx-auto grid max-w-5xl gap-6 px-4 py-6 md:grid-cols-[1fr_340px]">
      <div className="space-y-5">
        <h1 className="text-2xl font-bold text-brand-900">{t("checkout")}</h1>
        {forOther && <p className="rounded-xl bg-blue-50 px-4 py-2 text-sm text-blue-800">Order for customer <b>{context.customerName}</b></p>}
        <Card>
          <h2 className="mb-3 font-bold">{t("address")}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("name")}><Input value={form.customerName} onChange={set("customerName")} required minLength={2} autoComplete="name" /></Field>
            <Field label={t("phone")}><Input value={form.phone} onChange={set("phone")} required pattern="[6-9][0-9]{9}" inputMode="numeric" maxLength={10} placeholder="10-digit mobile" autoComplete="tel" /></Field>
            <div className="sm:col-span-2"><Field label="House no, street, landmark"><Textarea value={form.addressLine} onChange={set("addressLine")} required minLength={5} autoComplete="street-address" /></Field></div>
            <Field label={t("village")}>
              <Select value={form.villageId} onChange={set("villageId")}>
                <option value="">Select village (optional)</option>
                {villages.map((v) => <option key={v.id} value={v.id}>{v.name} – {v.mandal?.name}</option>)}
              </Select>
            </Field>
            <Field label={t("pincode")}><Input value={form.pincode} onChange={set("pincode")} pattern="[0-9]{6}" inputMode="numeric" maxLength={6} autoComplete="postal-code" /></Field>
            <div className="sm:col-span-2"><Field label="Notes for delivery (optional)"><Input value={form.notes} onChange={set("notes")} maxLength={300} /></Field></div>
          </div>
        </Card>
        <Card>
          <h2 className="mb-3 font-bold">{t("payment")}</h2>
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup">
            {([["UPI", t("upi"), QrCode], ["COD", t("cod"), Banknote]] as const).map(([val, label, Icon]) => (
              <button type="button" key={val} role="radio" aria-checked={method === val} onClick={() => setMethod(val)}
                className={cx("flex items-center gap-3 rounded-xl border-2 p-4 text-left text-sm font-semibold", method === val ? "border-brand-600 bg-brand-50" : "border-gray-200")}>
                <Icon className="h-6 w-6 text-brand-700" /> {label}
              </button>
            ))}
          </div>
          {method === "UPI" && <p className="mt-3 text-xs text-gray-600">After placing the order you will see a QR code. Scan it with PhonePe, Google Pay, Paytm or any UPI app.</p>}
        </Card>
      </div>

      <Card className="h-fit md:sticky md:top-32">
        <h2 className="mb-3 font-bold">Order summary</h2>
        <ul className="max-h-56 space-y-1 overflow-y-auto text-sm">
          {lines.map((l) => (
            <li key={l.product.id} className="flex justify-between gap-2">
              <span className="truncate">{ln(l.product)} × {l.qty}</span><span>{inr(unitPrice(l.product) * l.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex gap-2">
          <Input value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder="Coupon code" aria-label="Coupon code" />
          <Button type="button" variant="outline" onClick={applyCoupon} disabled={!coupon}>Apply</Button>
        </div>
        {!forOther && (user?.loyaltyPoints ?? 0) > 0 && maxPoints > 0 && (
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={usePoints} onChange={(e) => setUsePoints(e.target.checked)} className="h-4 w-4 accent-brand-600" />
            Use {Math.min(user!.loyaltyPoints, maxPoints)} {t("loyaltyPoints")} (you have {user!.loyaltyPoints})
          </label>
        )}
        <div className="mt-4 space-y-1.5 border-t border-gray-100 pt-3 text-sm">
          <div className="flex justify-between"><span>{t("subtotal")}</span><span>{inr(subtotal)}</span></div>
          {couponDiscount > 0 && <div className="flex justify-between text-brand-700"><span>Coupon {couponApplied?.code}</span><span>−{inr(couponDiscount)}</span></div>}
          {pointsDiscount > 0 && <div className="flex justify-between text-brand-700"><span>Points</span><span>−{inr(pointsDiscount)}</span></div>}
          <div className="flex justify-between"><span>{t("delivery")}</span><span>{deliveryFee === 0 ? <b className="text-brand-700">{t("free")}</b> : inr(deliveryFee)}</span></div>
          {deliveryFee > 0 && <p className="text-xs text-gray-500">Free delivery above {inr(settings.free_delivery_above)}</p>}
          <div className="flex justify-between border-t border-gray-100 pt-2 text-lg font-bold"><span>{t("total")}</span><span>{inr(total)}</span></div>
        </div>
        <Button type="submit" size="lg" loading={busy} className="mt-4 w-full">{t("placeOrder")} · {inr(total)}</Button>
      </Card>
    </form>
  );
}

export default function CheckoutPage() {
  return <RequireAuth><CheckoutInner /></RequireAuth>;
}
