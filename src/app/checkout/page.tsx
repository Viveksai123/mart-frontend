"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Banknote, MapPin, QrCode, Store, Truck } from "lucide-react";
import { DeliveryLocation, type ServiceCheck } from "@/components/DeliveryLocation";
import type { LL } from "@/components/map";
import { OrderWindowBanner } from "@/components/OrderWindowBanner";
import { RequireAuth } from "@/components/RequireAuth";
import { UpiPay } from "@/components/UpiPay";
import { Button, Card, cx, Field, Input, Select, Textarea, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { inr } from "@/lib/format";
import { useLang, useLocalName } from "@/lib/i18n";
import { orderWindow } from "@/lib/orderWindow";
import { loadSettings } from "@/lib/settings";
import type { Order, Settings, Village } from "@/lib/types";

function CheckoutInner() {
  const { user } = useAuth();
  const { lines, subtotal, context, clear, unitPrice } = useCart();
  const { t, L } = useLang();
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
  const [quote, setQuote] = useState<{ total: number; ref: string } | null>(null);
  const [deliveryMethod, setDeliveryMethod] = useState<"DOORSTEP" | "COLLECTION" | "SHOP_PICKUP">("DOORSTEP");
  const [location, setLocation] = useState<LL | null>(!forOther && user?.latitude != null && user?.longitude != null ? [user.latitude, user.longitude] : null);
  const [service, setService] = useState<ServiceCheck | null>(null);
  const [pickupPointId, setPickupPointId] = useState("");
  const [coupon, setCoupon] = useState("");
  const [couponApplied, setCouponApplied] = useState<{ code: string; discount: number } | null>(null);
  const [usePoints, setUsePoints] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadSettings().then(setSettings).catch(() => {});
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
  // Same rule as the backend: group orders free; pickup uses pickup_fee; doorstep free above the threshold
  const deliveryFee = context.groupOrderId ? 0
    : deliveryMethod !== "DOORSTEP" ? Number(settings.pickup_fee || 0)
    : afterDiscount >= Number(settings.free_delivery_above) ? 0 : Number(settings.delivery_fee);
  const codOn = settings.cod_enabled === "true";
  const payMethod = codOn ? method : "UPI";
  const win = orderWindow(settings);
  const closed = win.enforced && !win.open && user?.role !== "SUPER_ADMIN";
  const toFree = Number(settings.free_delivery_above) - afterDiscount;
  const total = afterDiscount + deliveryFee;
  // What the location allows (no zones configured yet = everything allowed)
  const methodAllowed = (m: typeof deliveryMethod) => !service || service.status === "not_configured" || service.methods.includes(m);
  const pickupOptions = deliveryMethod === "COLLECTION" ? service?.collectionPoints ?? [] : deliveryMethod === "SHOP_PICKUP" ? service?.shops ?? [] : [];
  const needsPickup = deliveryMethod !== "DOORSTEP" && !context.groupOrderId && (service?.status === "serviceable" || pickupOptions.length > 0);
  const locationProblem = !location ? L("Set your delivery location on the map", "మ్యాప్‌లో డెలివరీ లొకేషన్ సెట్ చేయండి")
    : service?.status === "not_serviceable" ? L("We don't deliver to this location yet", "ఈ లొకేషన్‌కు ఇంకా డెలివరీ లేదు")
    : !context.groupOrderId && !methodAllowed(deliveryMethod) ? L("Choose a delivery option available at your location", "మీ లొకేషన్‌లో ఉన్న డెలివరీ ఎంపికను ఎంచుకోండి")
    : needsPickup && !pickupOptions.some((p) => p.id === pickupPointId) ? L("Choose your pickup point", "పికప్ పాయింట్ ఎంచుకోండి")
    : null;

  const onService = (c: ServiceCheck | null) => {
    setService(c);
    if (c && c.status === "serviceable" && !c.methods.includes(deliveryMethod) && c.methods.length) setDeliveryMethod(c.methods[0]);
    setPickupPointId("");
  };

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

  const orderBody = () => ({
          items: lines.map((l) => ({ productId: l.product.id, qty: l.qty })),
          paymentMethod: payMethod,
          deliveryMethod: context.groupOrderId ? "DOORSTEP" : deliveryMethod,
          pickupPointId: needsPickup ? pickupPointId : undefined,
          latitude: location![0],
          longitude: location![1],
          ...form,
          pincode: form.pincode || undefined,
          villageId: form.villageId || undefined,
          notes: form.notes || undefined,
          couponCode: couponApplied?.code,
          pointsToUse: points || undefined,
          customerId: context.customerId,
          groupOrderId: context.groupOrderId,
  });

  /**
   * UPI is pay-first: get the exact amount from the server → customer pays → sends UTR + screenshot.
   * Only then is a payment request created; accounts approves it and it becomes an order.
   */
  const place = async (e: React.FormEvent) => {
    e.preventDefault();
    if (locationProblem) return toast(locationProblem, "error");
    setBusy(true);
    try {
      if (payMethod === "UPI") {
        setQuote(await api<{ total: number; ref: string }>("/orders/quote", { body: orderBody() }));
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        const order = await api<Order>("/orders", { body: orderBody() });
        clear();
        toast(t("orderPlaced"));
        router.replace(`/orders/${order.id}`);
      }
    } catch (err) {
      toast((err as Error).message, "error");
    }
    setBusy(false);
  };

  const sendPayment = async ({ utr, screenshot }: { utr: string; screenshot: string }) => {
    const order = await api<Order>("/orders", { body: { ...orderBody(), utr, screenshot, ref: quote!.ref, paidAmount: quote!.total } });
    clear();
    toast(L("Payment sent. Your order is confirmed once our team approves it.", "చెల్లింపు పంపారు. మా బృందం ఆమోదించిన తర్వాత ఆర్డర్ కన్ఫర్మ్ అవుతుంది."));
    router.replace(`/orders/${order.id}`);
  };

  if (quote)
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        <button type="button" onClick={() => setQuote(null)} className="flex items-center gap-1 text-sm font-medium text-brand-700"><ArrowLeft className="h-4 w-4" /> {L("Back to order details", "ఆర్డర్ వివరాలకు వెనక్కి")}</button>
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">{L("Pay to place your order", "ఆర్డర్ కోసం చెల్లించండి")}</h1>
        <p className="rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-900">
          {L("Your order is created only after payment. Pay the exact amount, then send the UTR number and screenshot. Our accounts team checks it and confirms your order.",
            "చెల్లింపు తర్వాతే ఆర్డర్ అవుతుంది. ఖచ్చితమైన మొత్తం చెల్లించి UTR నంబర్, స్క్రీన్‌షాట్ పంపండి. మా అకౌంట్స్ బృందం తనిఖీ చేసి ఆర్డర్ కన్ఫర్మ్ చేస్తుంది.")}
        </p>
        <UpiPay amount={quote.total} reference={quote.ref} onSubmit={sendPayment} />
      </div>
    );

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <form onSubmit={place} className="mx-auto grid max-w-5xl gap-6 px-4 py-6 md:grid-cols-[1fr_340px]">
      <div className="space-y-5">
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">{t("checkout")}</h1>
        <OrderWindowBanner compact />
        {forOther && <p className="rounded-xl bg-blue-50 px-4 py-2 text-sm text-blue-800">Order for customer <b>{context.customerName}</b></p>}
        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-semibold"><Step n={1} /> {t("address")}</h2>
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
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-sm font-medium text-gray-700">{L("Delivery location on map", "మ్యాప్‌లో డెలివరీ లొకేషన్")} <span className="text-red-600">*</span></p>
              <DeliveryLocation value={location} onChange={setLocation} onCheck={onService} />
            </div>
            <div className="sm:col-span-2"><Field label="Notes for delivery (optional)"><Input value={form.notes} onChange={set("notes")} maxLength={300} /></Field></div>
          </div>
        </Card>
        {!context.groupOrderId && (
          <Card>
            <h2 className="mb-3 flex items-center gap-2 font-semibold"><Step n={2} /> {L("How do you want to receive it?", "ఎలా అందుకోవాలనుకుంటున్నారు?")}</h2>
            <div className="grid gap-3 sm:grid-cols-3" role="radiogroup">
              {([
                ["DOORSTEP", L("Doorstep", "డోర్ డెలివరీ"), L("To your home", "మీ ఇంటికి"), Truck, true],
                ["COLLECTION", L("Collection point", "కలెక్షన్ సెంటర్"), L("Village pickup point", "గ్రామ పికప్ పాయింట్"), MapPin, settings.collection_enabled !== "false"],
                ["SHOP_PICKUP", L("Shop pickup", "షాప్ పికప్"), L("Local partner shop", "స్థానిక భాగస్వామి షాప్"), Store, settings.shop_pickup_enabled !== "false"],
              ] as const).filter((o) => o[4]).map(([val, label, sub, Icon]) => {
                const ok = methodAllowed(val);
                return (
                  <button type="button" key={val} role="radio" aria-checked={deliveryMethod === val} disabled={!ok} onClick={() => { setDeliveryMethod(val); setPickupPointId(""); }}
                    className={cx("flex items-start gap-3 rounded-xl border-2 p-3 text-left text-sm disabled:cursor-not-allowed disabled:opacity-45", deliveryMethod === val && ok ? "border-brand-600 bg-brand-50" : "border-gray-200")}>
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
                    <span><b className="block">{label}</b><span className="text-xs text-gray-600">{ok ? sub : L("Not available at your location", "మీ లొకేషన్‌లో లేదు")}</span></span>
                  </button>
                );
              })}
            </div>
            {deliveryMethod !== "DOORSTEP" && pickupOptions.length > 0 && (
              <div className="mt-3 space-y-2" role="radiogroup" aria-label={L("Pickup point", "పికప్ పాయింట్")}>
                <p className="text-sm font-semibold">{L("Choose your pickup point", "మీ పికప్ పాయింట్ ఎంచుకోండి")}</p>
                {pickupOptions.map((p) => (
                  <button type="button" key={p.id} role="radio" aria-checked={pickupPointId === p.id} onClick={() => setPickupPointId(p.id)}
                    className={cx("flex w-full items-start justify-between gap-3 rounded-xl border-2 p-3 text-left text-sm", pickupPointId === p.id ? "border-brand-600 bg-brand-50" : "border-gray-200")}>
                    <span>
                      <b className="block">{ln(p)}</b>
                      <span className="text-xs text-gray-600">{[p.address, p.hours, p.phone].filter(Boolean).join(" · ")}</span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-brand-700">{(p.distanceMeters / 1000).toFixed(1)} km</span>
                  </button>
                ))}
              </div>
            )}
            {deliveryMethod !== "DOORSTEP" && location && service?.status === "serviceable" && pickupOptions.length === 0 && (
              <p className="mt-3 text-xs text-red-600">{L("No pickup point near your location. Please choose doorstep delivery.", "మీ దగ్గర పికప్ పాయింట్ లేదు. డోర్ డెలివరీ ఎంచుకోండి.")}</p>
            )}
            {deliveryMethod === "DOORSTEP" && toFree > 0 && (
              <p className="mt-3 text-xs text-gray-600">{L(`Add ${inr(toFree)} more for free doorstep delivery.`, `ఉచిత డోర్ డెలివరీకి మరో ${inr(toFree)} జోడించండి.`)}</p>
            )}
          </Card>
        )}
        <Card>
          <h2 className="mb-3 flex items-center gap-2 font-semibold"><Step n={context.groupOrderId ? 2 : 3} /> {t("payment")}</h2>
          {codOn ? (
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup">
              {([["UPI", t("upi"), QrCode], ["COD", t("cod"), Banknote]] as const).map(([val, label, Icon]) => (
                <button type="button" key={val} role="radio" aria-checked={method === val} onClick={() => setMethod(val)}
                  className={cx("flex items-center gap-3 rounded-xl border-2 p-4 text-left text-sm font-semibold", method === val ? "border-brand-600 bg-brand-50" : "border-gray-200")}>
                  <Icon className="h-6 w-6 text-brand-700" /> {label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-xl border-2 border-brand-600 bg-brand-50 p-4 text-sm font-semibold"><QrCode className="h-6 w-6 text-brand-700" /> {t("upi")}</div>
          )}
          {payMethod === "UPI" && (
            <ol className="mt-3 list-decimal space-y-0.5 pl-5 text-xs text-gray-600">
              <li>{L("Tap Continue to pay – you will see our UPI QR with the exact amount.", "చెల్లింపుకు కొనసాగండి నొక్కండి – ఖచ్చితమైన మొత్తంతో UPI QR కనిపిస్తుంది.")}</li>
              <li>{L("Pay with PhonePe, Google Pay, Paytm or any UPI app.", "PhonePe, Google Pay, Paytm లేదా ఏదైనా UPI యాప్‌తో చెల్లించండి.")}</li>
              <li>{L("Send the 12-digit UTR number and the payment screenshot.", "12 అంకెల UTR నంబర్, చెల్లింపు స్క్రీన్‌షాట్ పంపండి.")}</li>
              <li>{L("Our accounts team approves the payment – then your order is created.", "మా అకౌంట్స్ బృందం ఆమోదించిన తర్వాత ఆర్డర్ అవుతుంది.")}</li>
            </ol>
          )}
        </Card>
      </div>

      <Card className="h-fit md:sticky md:top-32">
        <h2 className="mb-3 font-semibold">Order summary</h2>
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
          <div className="flex justify-between"><span>{t("delivery")}{deliveryMethod !== "DOORSTEP" && !context.groupOrderId ? ` (${deliveryMethod === "COLLECTION" ? L("pickup", "పికప్") : L("shop", "షాప్")})` : ""}</span><span>{deliveryFee === 0 ? <b className="text-brand-700">{t("free")}</b> : inr(deliveryFee)}</span></div>
          {deliveryFee > 0 && deliveryMethod === "DOORSTEP" && <p className="text-xs text-gray-500">{L(`Free doorstep delivery from ${inr(settings.free_delivery_above)}`, `${inr(settings.free_delivery_above)} నుంచి ఉచిత డోర్ డెలివరీ`)}</p>}
          <div className="flex justify-between border-t border-gray-100 pt-2 text-lg font-bold"><span>{t("total")}</span><span>{inr(total)}</span></div>
        </div>
        <Button type="submit" size="lg" loading={busy} disabled={closed} className="mt-4 w-full">{closed ? L("Orders are closed now", "ప్రస్తుతం ఆర్డర్లు మూసి ఉన్నాయి") : payMethod === "UPI" ? `${L("Continue to pay", "చెల్లింపుకు కొనసాగండి")} · ${inr(total)}` : `${t("placeOrder")} · ${inr(total)}`}</Button>
        <p className="mt-2 text-center text-xs text-gray-500">{L("Shopping credits are added after delivery.", "డెలివరీ తర్వాత షాపింగ్ క్రెడిట్లు జమ అవుతాయి.")}</p>
      </Card>
    </form>
  );
}

function Step({ n }: { n: number }) {
  return <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-800 text-xs font-bold text-white">{n}</span>;
}

export default function CheckoutPage() {
  return <RequireAuth><CheckoutInner /></RequireAuth>;
}
