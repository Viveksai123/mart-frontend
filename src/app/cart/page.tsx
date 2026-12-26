"use client";
import Link from "next/link";
import { Minus, Plus, ShoppingBasket, Trash2, X } from "lucide-react";
import { OrderWindowBanner } from "@/components/OrderWindowBanner";
import { Button, Card, Empty } from "@/components/ui";
import { useSettings } from "@/lib/settings";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { inr } from "@/lib/format";
import { useLang, useLocalName } from "@/lib/i18n";

export default function CartPage() {
  const { lines, setQty, remove, subtotal, mrpTotal, context, setContext, unitPrice } = useCart();
  const { user } = useAuth();
  const { t, L } = useLang();
  const s = useSettings();
  const freeAt = Number(s?.free_delivery_above || 0);
  const toFree = freeAt - subtotal;
  const ln = useLocalName();

  if (lines.length === 0)
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <Empty icon={<ShoppingBasket className="h-12 w-12" />} title={t("emptyCart")}>
          <Link href="/products"><Button>{t("startShopping")}</Button></Link>
        </Empty>
      </div>
    );

  return (
    <div className="mx-auto grid max-w-5xl gap-6 px-4 py-6 md:grid-cols-[1fr_320px]">
      <div>
        <h1 className="mb-4 text-2xl font-semibold tracking-tight text-gray-900">{t("cart")}</h1>
        <OrderWindowBanner compact className="mb-3" />
        {(context.groupOrderId || context.customerId) && (
          <div className="mb-3 flex items-center justify-between rounded-xl bg-sun-100 px-4 py-2 text-sm">
            <span>
              {context.groupOrderId && <>Group: <b>{context.groupName}</b> </>}
              {context.customerId && <>For customer: <b>{context.customerName}</b></>}
            </span>
            <button onClick={() => setContext({})} className="rounded p-1 hover:bg-sun-300" aria-label="Clear order context"><X className="h-4 w-4" /></button>
          </div>
        )}
        <ul className="space-y-3">
          {lines.map(({ product: p, qty }) => (
            <li key={p.id} className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-gray-50 text-gray-300" aria-hidden><ShoppingBasket className="h-6 w-6" strokeWidth={1.5} /></div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{ln(p)}</p>
                <p className="text-xs text-gray-500">{p.unit} · {inr(unitPrice(p))} each</p>
              </div>
              <div className="flex items-center rounded-xl border border-gray-300">
                <button onClick={() => setQty(p.id, qty - 1)} className="p-2" aria-label="Decrease"><Minus className="h-4 w-4" /></button>
                <span className="w-7 text-center text-sm font-bold">{qty}</span>
                <button onClick={() => setQty(p.id, qty + 1)} className="p-2" aria-label="Increase" disabled={qty >= p.stock}><Plus className="h-4 w-4" /></button>
              </div>
              <p className="w-16 text-right font-bold">{inr(unitPrice(p) * qty)}</p>
              <button onClick={() => remove(p.id)} className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${p.name}`}><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      </div>
      <Card className="h-fit md:sticky md:top-32">
        <div className="space-y-2 text-sm">
          <div className="flex justify-between"><span>MRP total</span><span className="text-gray-500 line-through">{inr(mrpTotal)}</span></div>
          <div className="flex justify-between font-semibold"><span>{t("subtotal")}</span><span>{inr(subtotal)}</span></div>
          {mrpTotal > subtotal && <div className="flex justify-between text-brand-700"><span>{t("youSave")}</span><span>{inr(mrpTotal - subtotal)}</span></div>}
          {freeAt > 0 && !context.groupOrderId && (
            <div className="rounded-xl bg-brand-50 p-3 text-xs text-brand-900">
              {toFree > 0
                ? L(`Add ${inr(toFree)} more for free doorstep delivery`, `ఉచిత డోర్ డెలివరీకి మరో ${inr(toFree)} జోడించండి`)
                : L("You get free doorstep delivery", "మీకు ఉచిత డోర్ డెలివరీ")}
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.min(100, (subtotal / freeAt) * 100)}%` }} /></div>
            </div>
          )}
          <p className="text-xs text-gray-500">{L("No minimum order. Delivery choice, coupons and credits are applied at checkout.", "కనీస ఆర్డర్ లేదు. డెలివరీ విధానం, కూపన్లు, క్రెడిట్లు చెకౌట్‌లో.")}</p>
        </div>
        <Link href={user ? "/checkout" : "/login?next=/checkout"}><Button size="lg" className="mt-4 w-full">{user ? t("checkout") : t("login")}</Button></Link>
      </Card>
    </div>
  );
}
