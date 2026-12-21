"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { Product } from "./types";

export interface CartLine { product: Product; qty: number }
/** Optional context: order is placed for another customer (associate) and/or inside a group order */
export interface CartContextInfo { customerId?: string; customerName?: string; groupOrderId?: string; groupName?: string }

interface CartCtx {
  lines: CartLine[];
  count: number;
  subtotal: number;
  mrpTotal: number;
  context: CartContextInfo;
  setContext: (c: CartContextInfo) => void;
  add: (p: Product, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  qtyOf: (id: string) => number;
  unitPrice: (p: Product) => number;
}

const Ctx = createContext<CartCtx>(null as never);
const KEY = "fm_cart_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [context, setContext] = useState<CartContextInfo>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
      if (saved.lines) setLines(saved.lines);
      if (saved.context) setContext(saved.context);
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify({ lines, context }));
  }, [lines, context, ready]);


  const value = useMemo<CartCtx>(() => {
    const up = (p: Product) => Number(context.groupOrderId && p.groupPrice ? p.groupPrice : p.price);
    return {
      lines,
      context,
      setContext,
      count: lines.reduce((s, l) => s + l.qty, 0),
      subtotal: lines.reduce((s, l) => s + up(l.product) * l.qty, 0),
      mrpTotal: lines.reduce((s, l) => s + Number(l.product.mrp) * l.qty, 0),
      add: (p, qty = 1) =>
        setLines((ls) => {
          const ex = ls.find((l) => l.product.id === p.id);
          if (ex) return ls.map((l) => (l.product.id === p.id ? { ...l, qty: Math.min(l.qty + qty, p.stock, 100) } : l));
          return [...ls, { product: p, qty: Math.min(qty, p.stock) }];
        }),
      setQty: (id, qty) =>
        setLines((ls) => (qty <= 0 ? ls.filter((l) => l.product.id !== id) : ls.map((l) => (l.product.id === id ? { ...l, qty: Math.min(qty, l.product.stock, 100) } : l)))),
      remove: (id) => setLines((ls) => ls.filter((l) => l.product.id !== id)),
      clear: () => {
        setLines([]);
        setContext({});
      },
      qtyOf: (id) => lines.find((l) => l.product.id === id)?.qty ?? 0,
      unitPrice: up,
    };
  }, [lines, context]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useCart = () => useContext(Ctx);
