"use client";
import { createContext, useContext, useEffect, useState } from "react";

export type Lang = "en" | "te";

const dict = {
  tagline: { en: "Together we buy. Together we save.", te: "కలిసి కొనుగోలు చేద్దాం. కలిసి ఆదా చేద్దాం." },
  brand: { en: "Mana Family Mart", te: "మన ఫ్యామిలీ మార్ట్" },
  community: { en: "My Community", te: "నా సమూహం" },
  invite: { en: "Invite", te: "ఆహ్వానించండి" },
  home: { en: "Home", te: "హోమ్" },
  shop: { en: "Shop", te: "షాప్" },
  groups: { en: "Group Orders", te: "గ్రూప్ ఆర్డర్లు" },
  myOrders: { en: "My Orders", te: "నా ఆర్డర్లు" },
  account: { en: "My Account", te: "నా ఖాతా" },
  login: { en: "Login", te: "లాగిన్" },
  logout: { en: "Logout", te: "లాగౌట్" },
  cart: { en: "Cart", te: "కార్ట్" },
  search: { en: "Search rice, dal, spices…", te: "బియ్యం, పప్పు, మసాలా వెతకండి…" },
  add: { en: "Add", te: "చేర్చు" },
  outOfStock: { en: "Out of stock", te: "స్టాక్ లేదు" },
  categories: { en: "Shop by Category", te: "వర్గాల వారీగా కొనండి" },
  allProducts: { en: "All Products", te: "అన్ని వస్తువులు" },
  all: { en: "All", te: "అన్నీ" },
  emptyCart: { en: "Your cart is empty", te: "మీ కార్ట్ ఖాళీగా ఉంది" },
  startShopping: { en: "Start shopping", te: "షాపింగ్ ప్రారంభించండి" },
  checkout: { en: "Checkout", te: "చెక్అవుట్" },
  subtotal: { en: "Subtotal", te: "ఉప మొత్తం" },
  delivery: { en: "Delivery", te: "డెలివరీ" },
  free: { en: "FREE", te: "ఉచితం" },
  total: { en: "Total", te: "మొత్తం" },
  youSave: { en: "You save", te: "మీకు ఆదా" },
  placeOrder: { en: "Place Order", te: "ఆర్డర్ చేయండి" },
  cod: { en: "Cash on Delivery", te: "డెలివరీ సమయంలో నగదు" },
  upi: { en: "Pay by UPI (scan QR)", te: "UPI ద్వారా చెల్లించండి (QR స్కాన్)" },
  address: { en: "Delivery Address", te: "డెలివరీ చిరునామా" },
  name: { en: "Full name", te: "పూర్తి పేరు" },
  phone: { en: "Mobile number", te: "మొబైల్ నంబర్" },
  pincode: { en: "Pincode", te: "పిన్‌కోడ్" },
  village: { en: "Village", te: "గ్రామం" },
  payment: { en: "Payment", te: "చెల్లింపు" },
  scanToPay: { en: "Scan this QR with any UPI app to pay", te: "చెల్లించడానికి ఏదైనా UPI యాప్‌తో ఈ QR స్కాన్ చేయండి" },
  enterUtr: { en: "After paying, enter the 12-digit UPI reference (UTR) number", te: "చెల్లించిన తర్వాత, 12-అంకెల UPI రిఫరెన్స్ (UTR) నంబర్ నమోదు చేయండి" },
  submit: { en: "Submit", te: "సమర్పించండి" },
  loyaltyPoints: { en: "Shopping credits", te: "షాపింగ్ క్రెడిట్లు" },
  referralId: { en: "Your invite code", te: "మీ ఆహ్వాన కోడ్" },
  welcome: { en: "Mana Family Mart", te: "మన ఫ్యామిలీ మార్ట్" },
  heroSub: {
    en: "Families in your ward and village order together. We combine the orders, buy in bulk from wholesalers and deliver to your door or a nearby pickup point.",
    te: "మీ వార్డు, గ్రామంలోని కుటుంబాలు కలిసి ఆర్డర్ చేస్తాయి. మేము ఆర్డర్లను కలిపి హోల్‌సేల్‌గా కొని, మీ ఇంటికి లేదా దగ్గరి పికప్ పాయింట్‌కు అందిస్తాము.",
  },
  shopNow: { en: "Shop Now", te: "ఇప్పుడే కొనండి" },
  joinGroup: { en: "Join a Group Order", te: "గ్రూప్ ఆర్డర్‌లో చేరండి" },
  loginToContinue: { en: "Please log in to continue", te: "కొనసాగించడానికి దయచేసి లాగిన్ అవ్వండి" },
  orderPlaced: { en: "Order placed successfully!", te: "ఆర్డర్ విజయవంతంగా జరిగింది!" },
  dashboard: { en: "Dashboard", te: "డాష్‌బోర్డ్" },
} satisfies Record<string, Record<Lang, string>>;

export type TKey = keyof typeof dict;

/** t(key) for shared words; L(en, te) for one-off bilingual text */
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: TKey) => string; L: (en: string, te: string) => string }>(null as never);

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    const saved = localStorage.getItem("fm_lang");
    if (saved === "te" || saved === "en") setLangState(saved);
  }, []);
  const setLang = (l: Lang) => {
    localStorage.setItem("fm_lang", l);
    document.documentElement.lang = l;
    setLangState(l);
  };
  const t = (k: TKey) => dict[k][lang];
  const L = (en: string, te: string) => (lang === "te" ? te : en);
  return <Ctx.Provider value={{ lang, setLang, t, L }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

/** Pick the Telugu name when Telugu is selected (falls back to English) */
export const useLocalName = () => {
  const { lang } = useLang();
  return (o: { name: string; nameTe?: string | null }) => (lang === "te" && o.nameTe ? o.nameTe : o.name);
};
