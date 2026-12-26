"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BadgePercent, CalendarDays, CheckCircle2, HeartHandshake, Home as HomeIcon, MapPin, PackageCheck, QrCode, ShoppingBasket, Store, Truck, UserPlus } from "lucide-react";
import { ReferredByCard, useCommunity } from "@/components/Community";
import { OrderWindowBanner } from "@/components/OrderWindowBanner";
import { ProductCard } from "@/components/ProductCard";
import { Button, Card, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { inr } from "@/lib/format";
import { useLang, useLocalName } from "@/lib/i18n";
import { daysLabel, orderWindow } from "@/lib/orderWindow";
import { useSettings } from "@/lib/settings";
import type { Category, Product } from "@/lib/types";

/** Basket with rice, dal & oil between two village houses – the plan's cover art */
function BasketArt() {
  return (
    <svg viewBox="0 0 360 240" className="w-full max-w-md" role="img" aria-label="A grocery basket with rice, dal and oil">
      <rect width="360" height="240" rx="28" fill="#124d3a" />
      <circle cx="180" cy="112" r="88" fill="#2e6b4f" />
      <rect x="128" y="40" width="40" height="100" rx="8" fill="#e9c98f" />
      <rect x="134" y="54" width="28" height="20" rx="4" fill="#124d3a" />
      <text x="148" y="68" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff">RICE</text>
      <rect x="174" y="62" width="32" height="78" rx="7" fill="#d9a441" />
      <text x="190" y="82" textAnchor="middle" fontSize="9" fontWeight="700" fill="#124d3a">DAL</text>
      <rect x="212" y="58" width="30" height="82" rx="8" fill="#de8f4a" />
      <rect x="219" y="46" width="16" height="14" rx="3" fill="#124d3a" />
      <rect x="216" y="80" width="22" height="18" rx="4" fill="#faf6ee" />
      <text x="227" y="92" textAnchor="middle" fontSize="8" fontWeight="700" fill="#124d3a">OIL</text>
      <circle cx="118" cy="132" r="16" fill="#e0845a" /><circle cx="132" cy="138" r="14" fill="#cf6a49" />
      <circle cx="246" cy="130" r="17" fill="#7fae86" /><circle cx="234" cy="140" r="12" fill="#9cc27f" />
      <rect x="104" y="136" width="152" height="14" rx="5" fill="#0d3a2b" />
      <path d="M110 150h140l-6 50a10 10 0 0 1-10 9h-108a10 10 0 0 1-10-9z" fill="#f5d99f" />
      <path d="M122 164h116M124 178h112M126 192h108" stroke="#c18c2c" strokeWidth="1.5" />
      <rect x="148" y="168" width="64" height="20" rx="6" fill="#faf6ee" />
      <text x="180" y="182" textAnchor="middle" fontSize="11" fontWeight="800" fill="#124d3a">MANA</text>
      <path d="M22 168l22-18 22 18z" fill="#2e7d57" /><rect x="28" y="168" width="32" height="26" rx="2" fill="#fff" /><rect x="40" y="178" width="8" height="16" fill="#124d3a" />
      <path d="M294 168l22-18 22 18z" fill="#2e7d57" /><rect x="300" y="168" width="32" height="26" rx="2" fill="#fff" /><rect x="312" y="178" width="8" height="16" fill="#124d3a" />
      <path d="M66 190h36M258 190h36" stroke="#e9c98f" strokeWidth="2" />
    </svg>
  );
}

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

  const facts = [
    { big: inr(2000), title: L("Welcome grocery kit", "వెల్కమ్ కిట్"), sub: L("About 25–30 everyday items – rice, dal, oil, spices", "సుమారు 25–30 నిత్యావసర వస్తువులు – బియ్యం, పప్పు, నూనె, మసాలాలు") },
    { big: "₹0", title: L("Minimum on repeat orders", "రీపర్చేజ్ కనీస ఆర్డర్"), sub: L("Buy any quantity, any time the window is open", "ఎంత కావాలంటే అంత కొనండి") },
    { big: w.enforced ? `${w.days.length} ${L("days", "రోజులు")}` : "7", title: L("Weekly order window", "వారపు ఆర్డర్ రోజులు"), sub: windowDays },
  ];

  const free = Number(s?.free_delivery_above || 0);
  const deliveries = [
    { icon: Truck, title: L("Doorstep", "డోర్ డెలివరీ"), sub: L("To your home", "మీ ఇంటికి"), fee: free ? L(`Free above ${inr(free)}`, `${inr(free)} పైన ఉచితం`) : "", show: true },
    { icon: MapPin, title: L("Collection point", "కలెక్షన్ సెంటర్"), sub: L("Village distribution point", "గ్రామ స్టాక్ పాయింట్"), fee: "", show: s?.collection_enabled !== "false" },
    { icon: Store, title: L("Shop pickup", "షాప్ పికప్"), sub: L("A local partner shop", "స్థానిక భాగస్వామి షాప్"), fee: "", show: s?.shop_pickup_enabled !== "false" },
  ].filter((d) => d.show);

  return (
    <div>
      {/* 1. Who we are */}
      <section className="border-b border-brand-100 bg-cream">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 md:grid-cols-2 md:py-14">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-sun-500">{L("Community grocery buying", "సమూహ కిరాణా కొనుగోలు")}</p>
            <h1 className="mt-2 text-4xl font-extrabold leading-tight text-brand-800 sm:text-5xl">{t("brand")}</h1>
            <p className="mt-2 text-2xl font-bold leading-snug text-brand-900">{t("tagline")}</p>
            <p className="mt-4 max-w-lg text-gray-700">{t("heroSub")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/products"><Button size="lg">{t("shopNow")}</Button></Link>
              <Link href={user ? "/community" : "/login?next=/community"}><Button size="lg" variant="sun"><UserPlus className="h-5 w-5" /> {L("Invite families", "కుటుంబాలను ఆహ్వానించండి")}</Button></Link>
            </div>
          </div>
          <div className="flex justify-center"><BasketArt /></div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-4 pt-6">
        {/* 2. Can I order today? */}
        <OrderWindowBanner />

        {/* 3. How it works */}
        <section aria-labelledby="how">
          <h2 id="how" className="mb-4 text-2xl font-bold text-brand-900">{L("How it works", "ఇది ఎలా పనిచేస్తుంది")}</h2>
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ icon: Icon, title, sub }, i) => (
              <li key={title} className="relative rounded-2xl border border-brand-100 bg-white p-5">
                <span className="absolute right-4 top-4 flex h-7 w-7 items-center justify-center rounded-full bg-brand-800 text-sm font-bold text-white">{i + 1}</span>
                <Icon className="h-8 w-8 text-brand-600" />
                <p className="mt-3 font-bold text-brand-900">{title}</p>
                <p className="mt-1 text-sm text-gray-600">{sub}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* 4. Key facts from the plan */}
        <section className="grid gap-3 sm:grid-cols-3">
          {facts.map((f, i) => (
            <Card key={f.title} className="bg-brand-50">
              <p className="text-3xl font-extrabold text-brand-800">{f.big}</p>
              <p className="mt-1 font-bold">{f.title}</p>
              <p className="text-sm text-gray-600">{f.sub}</p>
              {i === 0 && (kit ? (
                <Button size="sm" className="mt-3" onClick={() => add(kit)} disabled={kit.stock < 1}>{L("Add kit to cart", "కిట్ కార్ట్‌లో చేర్చండి")}</Button>
              ) : (
                <p className="mt-2 text-xs text-gray-500">{L("Kit items and brands are being finalised.", "కిట్ వస్తువులు, బ్రాండ్లు ఖరారు చేస్తున్నాం.")}</p>
              ))}
            </Card>
          ))}
        </section>

        {/* 5. Community */}
        <section className="overflow-hidden rounded-3xl bg-brand-800 text-white">
          <div className="grid gap-6 p-6 md:grid-cols-[1.3fr_1fr] md:p-8">
            <div>
              <HeartHandshake className="h-10 w-10 text-sun-300" />
              <h2 className="mt-3 text-2xl font-bold">{L("Stronger together – grow your community", "కలిసి ఉంటే బలం – మీ సమూహాన్ని పెంచండి")}</h2>
              <p className="mt-2 text-brand-100">
                {L("When more families in your ward order together, we can buy bigger quantities and deliver to one place. Invite your neighbours with your personal code and see everyone who joined.",
                  "మీ వార్డులో ఎక్కువ కుటుంబాలు కలిసి ఆర్డర్ చేస్తే, పెద్ద మొత్తంలో కొని ఒకే చోటకు డెలివరీ చేయగలం. మీ కోడ్‌తో పొరుగువారిని ఆహ్వానించి, ఎవరు చేరారో చూడండి.")}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
                <span className="rounded-full bg-white/10 px-3 py-1">10 {L("wards", "వార్డులు")} × 50 {L("families", "కుటుంబాలు")} = 500 {L("orders bought together", "కలిపి కొనే ఆర్డర్లు")}</span>
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href={user ? "/community" : "/login?next=/community"}><Button variant="sun"><UserPlus className="h-4 w-4" /> {L("Open my community", "నా సమూహం చూడండి")}</Button></Link>
                <Link href="/groups"><Button className="border border-white/40 bg-white/10 hover:bg-white/20">{t("joinGroup")}</Button></Link>
              </div>
            </div>
            {user ? <HomeReferredBy /> : (
              <div className="rounded-2xl bg-white/10 p-5 text-sm">
                <p className="font-bold text-sun-300">{L("Got an invite code?", "ఆహ్వాన కోడ్ ఉందా?")}</p>
                <p className="mt-1 text-brand-100">{L("Open the invite link or QR your neighbour sent you, then sign in. We will remember who referred you.", "మీ పొరుగువారు పంపిన లింక్ లేదా QR తెరిచి లాగిన్ అవ్వండి. మిమ్మల్ని ఎవరు ఆహ్వానించారో గుర్తుంచుకుంటాము.")}</p>
                <Link href="/login"><Button size="sm" variant="sun" className="mt-3">{t("login")}</Button></Link>
              </div>
            )}
          </div>
        </section>

        {/* 6. Delivery choices */}
        <section>
          <h2 className="mb-4 text-2xl font-bold text-brand-900">{L("Choose how you receive your order", "మీ ఆర్డర్ ఎలా అందుకోవాలో ఎంచుకోండి")}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {deliveries.map(({ icon: Icon, title, sub, fee }) => (
              <Card key={title} className="flex items-start gap-3">
                <Icon className="h-8 w-8 shrink-0 text-brand-600" />
                <div><p className="font-bold">{title}</p><p className="text-sm text-gray-600">{sub}</p>{fee && <p className="mt-1 text-xs font-semibold text-brand-700">{fee}</p>}</div>
              </Card>
            ))}
          </div>
        </section>

        {/* 7. Shop */}
        <section>
          <h2 className="mb-4 text-2xl font-bold text-brand-900">{t("categories")}</h2>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {cats.map((c) => (
              <Link key={c.id} href={`/products?category=${c.slug}`}
                className="flex flex-col items-center gap-2 rounded-2xl border border-brand-100 bg-white p-4 text-center transition hover:border-brand-500 hover:shadow">
                <span className="text-3xl" aria-hidden>{c.icon}</span>
                <span className="text-xs font-semibold leading-tight text-gray-800">{ln(c)}</span>
              </Link>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-2xl font-bold text-brand-900"><BadgePercent className="h-6 w-6 text-sun-500" /> {L("Daily essentials", "నిత్యావసరాలు")}</h2>
            <Link href="/products" className="text-sm font-semibold text-brand-700 hover:underline">{t("allProducts")} →</Link>
          </div>
          {!products ? <Spinner /> : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {products.filter((p) => p.sku !== s?.welcome_kit_sku).slice(0, 10).map((p) => <ProductCard key={p.id} p={p} />)}
            </div>
          )}
        </section>

        <p className="flex items-center gap-2 text-xs text-gray-500"><HomeIcon className="h-3.5 w-3.5" /><CalendarDays className="h-3.5 w-3.5" />
          {L("Prices and delivery fees are shown before you pay. Shopping credits can be used on future orders only.", "చెల్లించే ముందే ధరలు, డెలివరీ ఛార్జీలు చూపిస్తాము. షాపింగ్ క్రెడిట్లు తదుపరి ఆర్డర్లలో మాత్రమే ఉపయోగించవచ్చు.")}
        </p>
      </div>
    </div>
  );
}

function HomeReferredBy() {
  const { data } = useCommunity();
  const { L } = useLang();
  return (
    <div className="space-y-3">
      <ReferredByCard data={data} className="text-gray-900" />
      {data && (
        <div className="rounded-2xl bg-white/10 p-4 text-center">
          <p className="text-3xl font-extrabold text-sun-300">{data.total}</p>
          <p className="text-sm text-brand-100">{L("families joined with your code", "మీ కోడ్‌తో చేరిన కుటుంబాలు")}</p>
        </div>
      )}
    </div>
  );
}
