"use client";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { inviteLink } from "@/lib/deeplink";
import { Copy, MessageCircle, Share2, UserPlus } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { Card, cx, useToast } from "./ui";

/** Invite families to your community: code, QR and one-tap WhatsApp share */
export function ReferralCard({ code, title, className }: { code: string; title?: string; className?: string }) {
  const { L } = useLang();
  const toast = useToast();
  const [link, setLink] = useState("");
  const [dest, setDest] = useState("/");
  useEffect(() => setLink(inviteLink(code, dest)), [code, dest]);
  const destinations: [string, string][] = [
    ["/", L("Home page", "హోమ్ పేజీ")],
    ["/products", L("Shop – all groceries", "షాప్ – అన్ని సరుకులు")],
    ["/groups", L("Group orders in the village", "గ్రామ గ్రూప్ ఆర్డర్లు")],
  ];

  const message = L(
    `Join me on Mana Family Mart – our families order groceries together and get them delivered in our village. Use my invite code ${code}: ${link}`,
    `మన ఫ్యామిలీ మార్ట్‌లో చేరండి – మన కుటుంబాలు కలిసి కిరాణా ఆర్డర్ చేసి గ్రామంలోనే డెలివరీ పొందుతాయి. నా ఆహ్వాన కోడ్ ${code}: ${link}`,
  );

  const share = async () => {
    if (navigator.share) await navigator.share({ title: "Mana Family Mart", text: message, url: link }).catch(() => {});
    else {
      await navigator.clipboard.writeText(message);
      toast(L("Invite message copied", "ఆహ్వాన సందేశం కాపీ అయింది"));
    }
  };

  return (
    <Card className={cx("overflow-hidden bg-brand-800 text-white", className)}>
      <div className="flex items-center gap-2 text-sun-300">
        <UserPlus className="h-5 w-5" />
        <p className="text-sm font-bold uppercase tracking-wide">{title ?? L("Invite families", "కుటుంబాలను ఆహ్వానించండి")}</p>
      </div>
      <p className="mt-1 text-sm text-brand-100">
        {L("Share your code with neighbours and relatives. When they join, they become part of your community.",
          "మీ కోడ్‌ను పొరుగువారు, బంధువులతో పంచుకోండి. వారు చేరితే మీ సమూహంలో భాగం అవుతారు.")}
      </p>
      <div className="mt-3 flex items-center gap-2">
        <p className="rounded-xl bg-white/10 px-3 py-1.5 font-mono text-2xl font-semibold tracking-wider text-sun-300">{code}</p>
        <button onClick={() => { navigator.clipboard.writeText(code); toast(L("Code copied", "కోడ్ కాపీ అయింది")); }}
          className="rounded-lg p-2 hover:bg-white/10" aria-label={L("Copy code", "కోడ్ కాపీ")}><Copy className="h-4 w-4" /></button>
      </div>
      <label className="mt-3 block text-xs text-brand-100">
        {L("Link opens", "లింక్ తెరిచేది")}
        <select value={dest} onChange={(e) => setDest(e.target.value)} className="mt-1 block w-full rounded-lg border-0 bg-white/10 px-2 py-1.5 text-sm text-white">
          {destinations.map(([v, l]) => <option key={v} value={v} className="text-gray-900">{l}</option>)}
        </select>
      </label>
      {link && (
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="w-fit rounded-xl bg-white p-2"><QRCodeSVG value={link} size={108} /></div>
          <div className="flex-1 space-y-2 text-sm">
            <p className="text-brand-100">{L("They can also scan this QR to join.", "ఈ QR స్కాన్ చేసి కూడా చేరవచ్చు.")}</p>
            <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-3 py-2.5 font-bold text-white hover:brightness-95">
              <MessageCircle className="h-4 w-4" /> {L("Share on WhatsApp", "WhatsApp లో పంపండి")}
            </a>
            <button onClick={share} className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 font-semibold hover:bg-white/20">
              <Share2 className="h-4 w-4" /> {L("Other ways to share", "ఇతర మార్గాల్లో పంపండి")}
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}
