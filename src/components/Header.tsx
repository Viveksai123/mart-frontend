"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { HeartHandshake, Home, LayoutDashboard, LogOut, Package, Search, ShoppingCart, Truck, User, Users, Wallet } from "lucide-react";
import { homeFor, STAFF, useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useLang } from "@/lib/i18n";
import { useSettings } from "@/lib/settings";
import { pretty } from "@/lib/format";
import { Logo } from "./Logo";
import { cx } from "./ui";

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div className="flex rounded-full border border-gray-200 bg-white p-0.5 text-xs font-semibold" role="group" aria-label="Language">
      {(["en", "te"] as const).map((l) => (
        <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
          className={cx("rounded-full px-2.5 py-1", lang === l ? "bg-brand-600 text-white" : "text-gray-600")}>
          {l === "en" ? "EN" : "తె"}
        </button>
      ))}
    </div>
  );
}

export function Header() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const { t } = useLang();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState(false);
  const isStaff = user && STAFF.includes(user.role);

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/products?q=${encodeURIComponent(q)}`);
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur">
      <div className="bg-brand-800 py-1 text-center text-xs font-semibold text-sun-300">{t("tagline")}</div>
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        <Logo />
        <form onSubmit={search} className="relative mx-2 hidden flex-1 md:block" role="search">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} aria-label="Search products"
            className="w-full rounded-full border border-gray-200 bg-gray-50 py-2.5 pl-9 pr-4 text-sm outline-none focus:border-brand-500 focus:bg-white" />
        </form>
        <nav className="ml-auto flex items-center gap-1 sm:gap-2">
          <div className="hidden sm:block"><LangToggle /></div>
          <Link href={user ? "/community" : "/login?next=/community"} className="hidden items-center gap-1.5 rounded-xl bg-sun-100 px-3 py-2 text-sm font-semibold text-brand-900 hover:bg-sun-300 md:flex">
            <HeartHandshake className="h-4 w-4" /> {t("community")}
          </Link>
          <Link href="/groups" className="hidden rounded-xl px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 lg:block">{t("groups")}</Link>
          {user && (
            <Link href="/orders" className="hidden rounded-xl px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 lg:block">{t("myOrders")}</Link>
          )}
          <Link href="/cart" className="relative rounded-xl p-2.5 text-brand-800 hover:bg-brand-50" aria-label={`${t("cart")}, ${count} items`}>
            <ShoppingCart className="h-6 w-6" />
            {count > 0 && <span className="absolute -right-0.5 -top-0.5 rounded-full bg-sun-400 px-1.5 text-xs font-bold text-brand-900">{count}</span>}
          </Link>
          {user ? (
            <div className="relative">
              <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 rounded-full border border-gray-200 p-1 pr-3 hover:bg-gray-50" aria-expanded={menu} aria-haspopup="menu">
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.avatarUrl} alt="" className="h-8 w-8 rounded-full" referrerPolicy="no-referrer" />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700">{user.name[0]}</span>
                )}
                <span className="hidden max-w-24 truncate text-sm font-medium sm:block">{user.name.split(" ")[0]}</span>
              </button>
              {menu && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-gray-200 bg-white p-2 shadow-xl" role="menu" onClick={() => setMenu(false)}>
                  <div className="border-b border-gray-100 px-3 pb-2 pt-1">
                    <p className="truncate text-sm font-semibold">{user.name}</p>
                    <p className="text-xs text-brand-700">{pretty(user.role)}</p>
                  </div>
                  {homeFor(user.role) !== "/" && (
                    <MenuLink href={homeFor(user.role)} icon={<LayoutDashboard className="h-4 w-4" />}>{t("dashboard")}</MenuLink>
                  )}
                  {(isStaff || user.role === "SALES_ASSOCIATE") && user.role !== "SALES_ASSOCIATE" && (
                    <MenuLink href="/associate" icon={<Wallet className="h-4 w-4" />}>Sales & Earnings</MenuLink>
                  )}
                  <MenuLink href="/community" icon={<HeartHandshake className="h-4 w-4" />}>{t("community")}</MenuLink>
                  <MenuLink href="/account" icon={<User className="h-4 w-4" />}>{t("account")}</MenuLink>
                  <MenuLink href="/orders" icon={<Package className="h-4 w-4" />}>{t("myOrders")}</MenuLink>
                  <MenuLink href="/groups" icon={<Users className="h-4 w-4" />}>{t("groups")}</MenuLink>
                  <button onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50" role="menuitem">
                    <LogOut className="h-4 w-4" /> {t("logout")}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">{t("login")}</Link>
          )}
        </nav>
      </div>
      <form onSubmit={search} className="px-4 pb-3 md:hidden" role="search">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} aria-label="Search products"
            className="w-full rounded-full border border-gray-200 bg-gray-50 py-2.5 pl-9 pr-4 text-sm outline-none focus:border-brand-500" />
        </div>
      </form>
    </header>
  );
}

function MenuLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50" role="menuitem">
      {icon} {children}
    </Link>
  );
}

/** Mobile bottom navigation */
export function BottomNav() {
  const path = usePathname();
  const { user } = useAuth();
  const { count } = useCart();
  const { t } = useLang();
  if (path.startsWith("/admin")) return null;
  const items = [
    { href: "/", label: t("home"), icon: Home },
    { href: "/products", label: t("shop"), icon: Search },
    { href: user ? "/community" : "/login?next=/community", label: t("community"), icon: HeartHandshake },
    { href: "/cart", label: t("cart"), icon: ShoppingCart, badge: count },
    user?.role === "DELIVERY_PARTNER"
      ? { href: "/delivery", label: "Deliveries", icon: Truck }
      : { href: user ? "/orders" : "/login", label: user ? t("myOrders") : t("login"), icon: user ? Package : User },
  ];
  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-gray-200 bg-white md:hidden" aria-label="Main">
      {items.map(({ href, label, icon: Icon, badge }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href.split("?")[0]) && !href.startsWith("/login");
        return (
          <Link key={href} href={href} className={cx("relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium", active ? "text-brand-700" : "text-gray-500")}>
            <Icon className="h-5 w-5" />
            <span className="max-w-full truncate px-1">{label}</span>
            {!!badge && <span className="absolute right-1/4 top-1 rounded-full bg-sun-400 px-1.5 text-[10px] font-bold text-brand-900">{badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function Footer() {
  const { t, L } = useLang();
  const s = useSettings();
  return (
    <footer className="no-print mt-16 bg-brand-900 pb-24 pt-10 text-brand-100 md:pb-10">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo light />
          <p className="mt-3 text-sm font-semibold text-sun-300">{t("tagline")}</p>
          <p className="mt-1 text-sm text-brand-200">{L("Community grocery buying for villages and towns.", "గ్రామాలు, పట్టణాల కోసం సమూహ కిరాణా కొనుగోలు.")}</p>
        </div>
        <div className="text-sm">
          <p className="mb-2 font-semibold text-white">{t("shop")}</p>
          <ul className="space-y-1">
            <li><Link href="/products" className="hover:text-sun-300">{t("allProducts")}</Link></li>
            <li><Link href="/community" className="hover:text-sun-300">{t("community")}</Link></li>
            <li><Link href="/groups" className="hover:text-sun-300">{t("groups")}</Link></li>
            <li><Link href="/orders" className="hover:text-sun-300">{t("myOrders")}</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="mb-2 font-semibold text-white">{L("Help", "సహాయం")}</p>
          <ul className="space-y-1">
            <li><Link href="/account#support" className="hover:text-sun-300">{L("Complaints, returns & refunds", "ఫిర్యాదులు, రిటర్న్‌లు, రీఫండ్‌లు")}</Link></li>
            <li>{L("Payment: UPI (verified by our team)", "చెల్లింపు: UPI (మా బృందం ధృవీకరిస్తుంది)")}{s?.cod_enabled === "true" ? L(" or cash on delivery", " లేదా డెలివరీ సమయంలో నగదు") : ""}</li>
            <li>{L("Delivery: doorstep, collection point or shop pickup", "డెలివరీ: ఇంటికి, కలెక్షన్ సెంటర్ లేదా షాప్ పికప్")}</li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="mb-2 font-semibold text-white">{L("Seller details", "విక్రేత వివరాలు")}</p>
          <ul className="space-y-1 text-brand-200">
            <li>{s?.seller_name || "Mana Family Mart"}</li>
            {s?.store_address && <li>{s.store_address}</li>}
            {s?.support_phone && <li>📞 <a href={`tel:${s.support_phone}`} className="hover:text-sun-300">{s.support_phone}</a></li>}
            {s?.support_email && <li>✉️ <a href={`mailto:${s.support_email}`} className="hover:text-sun-300">{s.support_email}</a></li>}
            {s?.fssai_number && <li>FSSAI: {s.fssai_number}</li>}
          </ul>
        </div>
      </div>
      <p className="mt-8 text-center text-xs text-brand-300">© {new Date().getFullYear()} Mana Family Mart</p>
    </footer>
  );
}
