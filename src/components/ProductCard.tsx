"use client";
import { Minus, Plus } from "lucide-react";
import { useCart } from "@/lib/cart";
import { discountPct, inr } from "@/lib/format";
import { useLang, useLocalName } from "@/lib/i18n";
import type { Product } from "@/lib/types";

const icons: Record<string, string> = { "rice-grains": "🌾", "dals-pulses": "🫘", "flours-rava": "🥣", spices: "🌶️", essentials: "🧂", "nuts-seeds": "🥜" };

export function ProductCard({ p }: { p: Product }) {
  const { add, setQty, qtyOf, context } = useCart();
  const { t, lang } = useLang();
  const ln = useLocalName();
  const qty = qtyOf(p.id);
  const price = context.groupOrderId && p.groupPrice ? p.groupPrice : p.price;
  const off = discountPct(p.mrp, price);
  const out = p.stock <= 0;

  return (
    <div className="flex flex-col rounded-2xl border border-gray-200 bg-white p-3 shadow-sm transition hover:shadow-md">
      <div className="relative flex aspect-[4/3] items-center justify-center rounded-xl bg-gradient-to-br from-brand-50 to-sun-100 text-5xl">
        {p.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.imageUrl} alt={p.name} className="h-full w-full rounded-xl object-cover" />
        ) : (
          <span aria-hidden>{icons[p.category?.slug ?? ""] ?? "🛒"}</span>
        )}
        {off > 0 && <span className="absolute left-2 top-2 rounded-md bg-sun-400 px-1.5 py-0.5 text-[11px] font-bold text-brand-900">{off}% OFF</span>}
      </div>
      <div className="mt-3 flex-1">
        <p className="line-clamp-2 text-sm font-semibold leading-snug text-gray-900">{ln(p)}</p>
        <p className="text-xs text-gray-500">{lang === "te" ? p.name : p.nameTe} · {p.unit}</p>
      </div>
      <div className="mt-2 flex items-end justify-between gap-2">
        <div>
          <p className="text-base font-bold text-brand-800">{inr(price)}</p>
          {off > 0 && <p className="text-xs text-gray-400 line-through">MRP {inr(p.mrp)}</p>}
        </div>
        {out ? (
          <span className="text-xs font-medium text-red-600">{t("outOfStock")}</span>
        ) : qty === 0 ? (
          <button onClick={() => add(p)} className="rounded-xl border-2 border-brand-600 px-4 py-1.5 text-sm font-bold text-brand-700 hover:bg-brand-600 hover:text-white">
            {t("add")}
          </button>
        ) : (
          <div className="flex items-center rounded-xl bg-brand-600 text-white">
            <button onClick={() => setQty(p.id, qty - 1)} className="p-2" aria-label={`Remove one ${p.name}`}><Minus className="h-4 w-4" /></button>
            <span className="min-w-6 text-center text-sm font-bold" aria-live="polite">{qty}</span>
            <button onClick={() => setQty(p.id, qty + 1)} className="p-2" aria-label={`Add one more ${p.name}`} disabled={qty >= p.stock}><Plus className="h-4 w-4" /></button>
          </div>
        )}
      </div>
    </div>
  );
}
