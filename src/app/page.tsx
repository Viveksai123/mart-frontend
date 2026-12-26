"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, CheckCircle2, ChevronRight, MapPin, PackageCheck, QrCode, ShieldCheck, ShoppingBasket, Store, Truck, UserPlus, Users } from "lucide-react";
import { ReferredByCard, useCommunity } from "@/components/Community";
import { OrderWindowBanner } from "@/components/OrderWindowBanner";
import { ProductCard } from "@/components/ProductCard";
import { Button, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { inr } from "@/lib/format";
import { useLang, useLocalName } from "@/lib/i18n";
import { daysLabel, orderWindow } from "@/lib/orderWindow";
import { useSettings } from "@/lib/settings";
import type { Category, Product } from "@/lib/types";

export default function HomePage() {
  const { t, L, lang } = useLang();
  const ln = useLocalName();
  const { user } = useAuth();
  const { add } = useCart();
  const s = useSettings();
  const [cats, setCats] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[] | null>(null);

  useEffect(() => {
    api<Category[]>("/categories").then(setCats).catch(() => {});
    api<Product[]>("/products").then(setProducts).catch(() => setProducts([]));
  }, []);

  const w = orderWindow(s);
  const windowDays = w.enforced ? daysLabel(w.days, lang === "te") : L("Every day", "ప్రతి రోజు");
  const kit = s?.welcome_kit_sku ? products?.find((p) => p.sku === s.welcome_kit_sku) : undefined;

  const steps = [
    { icon: ShoppingBasket, title: L("Choose your groceries", "సరుకులు ఎంచుకోండి"), sub: L(`Order on ${windowDays}. No minimum order.`, `${windowDays} రోజుల్లో ఆర్డర్ చేయండి. కనీస ఆర్డర్ లేదు.`) },
    { icon: QrCode, title: L("Pay by UPI QR", "UPI QR తో చెల్లించండి"), sub: L("Scan, pay, then type the 12-digit UTR number.", "స్కాన్ చేసి చెల్లించి, 12 అంకెల UTR నంబర్ ఇవ్వండి.") },
    { icon: CheckCircle2, title: L("We verify & buy in bulk", "ధృవీకరించి బల్క్‌గా కొంటాము"), sub: L("Our team checks your payment, combines all orders and buys wholesale.", "మా బృందం చెల్లింపు తనిఖీ చేసి, ఆర్డర్లను కలిపి హోల్‌సేల్‌గా కొంటుంది.") },
    { icon: PackageCheck, title: L("Quality-checked & delivered", "నాణ్యత తనిఖీ, డెలివరీ"), sub: L("Packed for your family and delivered or kept for pickup.", "మీ కుటుంబానికి ప్యాక్ చేసి ఇంటికి లేదా పికప్‌కు.") },
  ];

  const free = Number(s?.free_delivery_above || 0);
  const deliveries = [
    { icon: Truck, title: L("Doorstep", "డోర్ డెలివరీ"), sub: L("To your home", "మీ ఇంటికి"), fee: free ? L(`Free above ${inr(free)}`, `${inr(free)} పైన ఉచితం`) : "", show: true },
    { icon: MapPin, title: L("Collection point", "కలెక్షన్ సెంటర్"), sub: L("Village distribution point", "గ్రామ స్టాక్ పాయింట్"), fee: "", show: s?.collection_enabled !== "false" },
    { icon: Store, title: L("Shop pickup", "షాప్ పికప్"), sub: L("A local partner shop", "స్థానిక భాగస్వామి షాప్"), fee: "", show: s?.shop_pickup_enabled !== "false" },
  ].filter((d) => d.show);

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-gray-200 bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 md:grid-cols-[1.15fr_1fr] md:py-16">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-600">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" /> {L("Community grocery buying", "సమూహ కిరాణా కొనుగోలు")}
            </p>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.1] tracking-tight text-gray-900 sm:text-5xl">{t("tagline")}</h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-gray-600 sm:text-lg">{t("heroSub")}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/products"><Button size="lg">{t("shopNow")} <ArrowRight className="h-4 w-4" /></Button></Link>
              <Link href={user ? "/community" : "/login?next=/community"}><Button size="lg" variant="outline"><UserPlus className="h-4 w-4" /> {L("Invite families", "కుటుంబాలను ఆహ్వానించండి")}</Button></Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-600">
              {[L("No minimum on repeat orders", "రీ-ఆర్డర్‌కు కనీసం లేదు"), L("UPI payments verified by our team", "UPI చెల్లింపులు మా బృందం ధృవీకరిస్తుంది"), L("Telugu & English", "తెలుగు & ఇంగ్లీష్")].map((x) => (
                <li key={x} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-brand-600" /> {x}</li>
              ))}
            </ul>
          </div>

          {/* This week panel */}
          <div className="rounded-xl border border-gray-200 bg-white shadow-[0_8px_30px_rgba(16,24,40,0.06)]">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <p className="text-sm font-semibold text-gray-900">{L("This week", "ఈ వారం")}</p>
              {w.enforced && (
                <span className={w.open ? "rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 ring-1 ring-inset ring-brand-200" : "rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200"}>
                  {w.open ? L("Orders open", "ఆర్డర్లు తెరిచి ఉన్నాయి") : L("Orders closed", "ఆర్డర్లు మూసి ఉన్నాయి")}
                </span>
              )}
            </div>
            <dl className="divide-y divide-gray-100 text-sm">
              {[
                { icon: CalendarDays, k: L("Order days", "ఆర్డర్ రోజులు"), v: windowDays },
                { icon: Truck, k: L("Free doorstep delivery", "ఉచిత డోర్ డెలివరీ"), v: free ? L(`From ${inr(free)}`, `${inr(free)} నుండి`) : "—" },
                { icon: QrCode, k: L("Payment", "చెల్లింపు"), v: s?.cod_enabled === "true" ? L("UPI or cash on delivery", "UPI లేదా నగదు") : L("UPI QR", "UPI QR") },
                { icon: ShoppingBasket, k: L("Welcome kit", "వెల్కమ్ కిట్"), v: kit ? inr(kit.price) : L("Coming soon", "త్వరలో") },
              ].map(({ icon: Icon, k, v }) => (
                <div key={k} className="flex items-center gap-3 px-5 py-3.5">
                  <Icon className="h-4 w-4 text-gray-400" />
                  <dt className="flex-1 text-gray-600">{k}</dt>
                  <dd className="font-medium text-gray-900">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="border-t border-gray-100 px-5 py-4">
              {kit ? (
                <Button className="w-full" variant="secondary" onClick={() => add(kit)} disabled={kit.stock < 1}>{L("Add welcome kit to cart", "వెల్కమ్ కిట్ కార్ట్‌లో చేర్చండి")}</Button>
              ) : (
                <Link href="/products"><Button className="w-full" variant="secondary">{t("allProducts")}</Button></Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 pt-8">
        <OrderWindowBanner />

        {/* How it works */}
        <section aria-labelledby="how">
          <SectionTitle id="how" title={L("How it works", "ఇది ఎలా పనిచేస్తుంది")} sub={L("Four simple steps, every week.", "ప్రతి వారం నాలుగు సులభమైన దశలు.")} />
          <ol className="grid gap-px overflow-hidden rounded-xl border border-gray-200 bg-gray-200 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ icon: Icon, title, sub }, i) => (
              <li key={title} className="bg-white p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border border-gray-200 text-xs font-semibold text-gray-700 tabular-nums">{i + 1}</span>
                  <Icon className="h-4 w-4 text-brand-600" />
                </div>
                <p className="mt-4 font-medium text-gray-900">{title}</p>
                <p className="mt-1 text-sm leading-relaxed text-gray-500">{sub}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Shop */}
        <section>
          <SectionTitle title={t("categories")} action={<Link href="/products" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-800">{t("allProducts")} <ChevronRight className="h-4 w-4" /></Link>} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {cats.map((c) => (
              <Link key={c.id} href={`/products?category=${c.slug}`}
                className="group flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-800 transition hover:border-brand-300 hover:text-brand-800">
                <span className="truncate">{ln(c)}</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
              </Link>
            ))}
          </div>
        </section>

        <section>
          <SectionTitle title={L("Daily essentials", "నిత్యావసరాలు")} sub={L("Bought in bulk for the whole community.", "మొత్తం సమూహం కోసం బల్క్‌గా కొన్నవి.")} />
          {!products ? <Spinner /> : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {products.filter((p) => p.sku !== s?.welcome_kit_sku).slice(0, 10).map((p) => <ProductCard key={p.id} p={p} />)}
            </div>
          )}
        </section>

        {/* Community */}
        <section className="grid gap-8 rounded-xl border border-gray-200 bg-white p-6 md:grid-cols-[1.3fr_1fr] md:p-10">
          <div>
            <p className="flex items-center gap-2 text-sm font-medium text-brand-700"><Users className="h-4 w-4" /> {L("Community", "సమూహం")}</p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">{L("More families, better prices", "ఎక్కువ కుటుంబాలు, మంచి ధరలు")}</h2>
            <p className="mt-3 max-w-xl leading-relaxed text-gray-600">
              {L("When more families in your ward order together, we buy larger quantities and deliver to one place. Invite neighbours with your personal code and see everyone who joined.",
                "మీ వార్డులో ఎక్కువ కుటుంబాలు కలిసి ఆర్డర్ చేస్తే, పెద్ద మొత్తంలో కొని ఒకే చోటకు డెలివరీ చేయగలం. మీ కోడ్‌తో పొరుగువారిని ఆహ్వానించి, ఎవరు చేరారో చూడండి.")}
            </p>
            <dl className="mt-6 grid max-w-md grid-cols-3 gap-4 border-t border-gray-100 pt-6">
              {[["10", L("wards", "వార్డులు")], ["50", L("families each", "కుటుంబాలు")], ["500", L("orders together", "కలిపి ఆర్డర్లు")]].map(([n, l]) => (
                <div key={l}><dt className="text-2xl font-semibold tabular-nums text-gray-900">{n}</dt><dd className="text-xs text-gray-500">{l}</dd></div>
              ))}
            </dl>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={user ? "/community" : "/login?next=/community"}><Button><UserPlus className="h-4 w-4" /> {L("Open my community", "నా సమూహం చూడండి")}</Button></Link>
              <Link href="/groups"><Button variant="outline">{t("joinGroup")}</Button></Link>
            </div>
          </div>
          {user ? <HomeReferredBy /> : (
            <div className="self-start rounded-lg border border-gray-200 bg-gray-50 p-5 text-sm">
              <p className="font-medium text-gray-900">{L("Have an invite code?", "ఆహ్వాన కోడ్ ఉందా?")}</p>
              <p className="mt-1 leading-relaxed text-gray-600">{L("Open the invite link or QR your neighbour sent you, then sign in. We remember who referred you.", "మీ పొరుగువారు పంపిన లింక్ లేదా QR తెరిచి లాగిన్ అవ్వండి. మిమ్మల్ని ఎవరు ఆహ్వానించారో గుర్తుంచుకుంటాము.")}</p>
              <Link href="/login"><Button size="sm" variant="outline" className="mt-4">{t("login")}</Button></Link>
            </div>
          )}
        </section>

        {/* Delivery choices */}
        <section>
          <SectionTitle title={L("Delivery options", "డెలివరీ ఎంపికలు")} sub={L("Choose at checkout based on your location.", "మీ లొకేషన్ ఆధారంగా చెక్అవుట్‌లో ఎంచుకోండి.")} />
          <div className="grid gap-3 sm:grid-cols-3">
            {deliveries.map(({ icon: Icon, title, sub, fee }) => (
              <div key={title} className="flex items-start gap-4 rounded-xl border border-gray-200 bg-white p-5">
                <span className="rounded-lg border border-gray-200 p-2 text-gray-700"><Icon className="h-4 w-4" /></span>
                <div><p className="font-medium text-gray-900">{title}</p><p className="text-sm text-gray-500">{sub}</p>{fee && <p className="mt-1.5 text-xs font-medium text-brand-700">{fee}</p>}</div>
              </div>
            ))}
          </div>
        </section>

        <p className="flex items-start gap-2 border-t border-gray-200 pt-6 text-xs text-gray-500"><ShieldCheck className="h-4 w-4 shrink-0" />
          {L("Prices and delivery fees are shown before you pay. Shopping credits can be used on future orders only.", "చెల్లించే ముందే ధరలు, డెలివరీ ఛార్జీలు చూపిస్తాము. షాపింగ్ క్రెడిట్లు తదుపరి ఆర్డర్లలో మాత్రమే ఉపయోగించవచ్చు.")}
        </p>
      </div>
    </div>
  );
}

function SectionTitle({ id, title, sub, action }: { id?: string; title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 id={id} className="text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl">{title}</h2>
        {sub && <p className="mt-1 text-sm text-gray-500">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

function HomeReferredBy() {
  const { data } = useCommunity();
  const { L } = useLang();
  return (
    <div className="space-y-3">
      <ReferredByCard data={data} />
      {data && (
        <div className="rounded-lg border border-gray-200 p-4">
          <p className="text-2xl font-semibold tabular-nums text-gray-900">{data.total}</p>
          <p className="text-sm text-gray-500">{L("families joined with your code", "మీ కోడ్‌తో చేరిన కుటుంబాలు")}</p>
        </div>
      )}
    </div>
  );
}
