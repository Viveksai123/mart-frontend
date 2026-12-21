"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BadgePercent, Gift, Home as HomeIcon, Truck, Users } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { Button, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { useLang, useLocalName } from "@/lib/i18n";
import type { Category, Product } from "@/lib/types";

export default function HomePage() {
  const { t } = useLang();
  const ln = useLocalName();
  const [cats, setCats] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[] | null>(null);

  useEffect(() => {
    api<Category[]>("/categories").then(setCats).catch(() => {});
    api<Product[]>("/products").then(setProducts).catch(() => setProducts([]));
  }, []);

  const features = [
    { icon: Truck, title: "Home Delivery", sub: "To your doorstep" },
    { icon: Users, title: "Group Buying", sub: "Bulk prices for villages" },
    { icon: Gift, title: "Rewards", sub: "Earn loyalty points" },
    { icon: HomeIcon, title: "Mobile Van", sub: "Supermarket at your village" },
  ];

  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800 text-white">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sun-400/20 blur-2xl" aria-hidden />
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 md:grid-cols-2 md:py-16">
          <div>
            <span className="inline-block rounded-full bg-sun-400 px-3 py-1 text-xs font-bold text-brand-900">FAMILY MART</span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-5xl">{t("welcome")}</h1>
            <p className="mt-2 text-lg font-semibold text-sun-300">{t("tagline")}</p>
            <p className="mt-4 max-w-lg text-brand-100">{t("heroSub")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/products"><Button variant="sun" size="lg">{t("shopNow")}</Button></Link>
              <Link href="/groups"><Button size="lg" className="border border-white/40 bg-white/10 hover:bg-white/20">{t("joinGroup")}</Button></Link>
            </div>
          </div>
          <div className="hidden grid-cols-2 gap-3 md:grid">
            {features.map(({ icon: Icon, title, sub }) => (
              <div key={title} className="rounded-2xl bg-white/10 p-5 backdrop-blur">
                <Icon className="h-8 w-8 text-sun-300" />
                <p className="mt-3 font-bold">{title}</p>
                <p className="text-sm text-brand-100">{sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4">
        <div className="-mt-6 grid grid-cols-2 gap-3 md:hidden">
          {features.map(({ icon: Icon, title }) => (
            <div key={title} className="flex items-center gap-2 rounded-xl bg-white p-3 shadow-sm">
              <Icon className="h-5 w-5 text-brand-600" /><span className="text-sm font-semibold">{title}</span>
            </div>
          ))}
        </div>

        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold text-brand-900">{t("categories")}</h2>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {cats.map((c) => (
              <Link key={c.id} href={`/products?category=${c.slug}`}
                className="flex flex-col items-center gap-2 rounded-2xl border border-gray-200 bg-white p-4 text-center transition hover:border-brand-500 hover:shadow">
                <span className="text-3xl" aria-hidden>{c.icon}</span>
                <span className="text-xs font-semibold leading-tight text-gray-800">{ln(c)}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-bold text-brand-900"><BadgePercent className="h-5 w-5 text-sun-500" /> Daily Essentials</h2>
            <Link href="/products" className="text-sm font-semibold text-brand-700 hover:underline">{t("allProducts")} →</Link>
          </div>
          {!products ? <Spinner /> : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {products.slice(0, 10).map((p) => <ProductCard key={p.id} p={p} />)}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
