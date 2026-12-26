"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { PackageSearch, Users } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { cx, Empty, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { useLang, useLocalName } from "@/lib/i18n";
import type { Category, Product } from "@/lib/types";

function ProductsInner() {
  const params = useSearchParams();
  const q = params.get("q") || "";
  const category = params.get("category") || "";
  const { t } = useLang();
  const ln = useLocalName();
  const { context } = useCart();
  const [cats, setCats] = useState<Category[]>([]);
  const [all, setAll] = useState<Product[] | null>(null);

  useEffect(() => {
    api<Category[]>("/categories").then(setCats).catch(() => {});
    api<Product[]>("/products").then(setAll).catch(() => setAll([]));
  }, []);

  const list = useMemo(() => {
    if (!all) return null;
    const s = q.toLowerCase();
    return all.filter(
      (p) => (!category || p.category?.slug === category) && (!s || p.name.toLowerCase().includes(s) || (p.nameTe ?? "").includes(q) || p.sku.toLowerCase() === s),
    );
  }, [all, q, category]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      {context.groupOrderId && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-sun-100 px-4 py-3 text-sm font-medium text-brand-900">
          <Users className="h-4 w-4" /> Shopping for group order <b>{context.groupName}</b> — bulk prices applied.
        </div>
      )}
      {context.customerId && (
        <div className="mb-4 rounded-xl bg-blue-50 px-4 py-3 text-sm font-medium text-blue-800">
          Creating order for customer <b>{context.customerName}</b>
        </div>
      )}
      <h1 className="mb-4 text-2xl font-semibold tracking-tight text-gray-900">{q ? `Results for “${q}”` : t("allProducts")}</h1>
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1">
        <Link href="/products" className={cx("whitespace-nowrap rounded-lg border px-4 py-2 text-sm font-medium", !category ? "border-brand-800 bg-brand-800 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-gray-300")}>{t("all")}</Link>
        {cats.map((c) => (
          <Link key={c.id} href={`/products?category=${c.slug}`}
            className={cx("whitespace-nowrap rounded-lg border px-4 py-2 text-sm font-medium", category === c.slug ? "border-brand-800 bg-brand-800 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-gray-300")}>
            {ln(c)}
          </Link>
        ))}
      </div>
      {!list ? <Spinner /> : list.length === 0 ? (
        <Empty icon={<PackageSearch className="h-10 w-10" />} title="No products found" />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {list.map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      )}
    </div>
  );
}

export default function ProductsPage() {
  return <Suspense fallback={<Spinner />}><ProductsInner /></Suspense>;
}
