"use client";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { Copy, Share2 } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { Card, useToast } from "./ui";

export function ReferralCard({ code, title }: { code: string; title?: string }) {
  const { t } = useLang();
  const toast = useToast();
  const [link, setLink] = useState("");
  useEffect(() => setLink(`${window.location.origin}/r/${code}`), [code]);

  const share = async () => {
    const text = `Join FAMILY MART – groceries for every family! Use my referral code ${code}: ${link}`;
    if (navigator.share) await navigator.share({ title: "FAMILY MART", text, url: link }).catch(() => {});
    else {
      await navigator.clipboard.writeText(text);
      toast("Invite link copied");
    }
  };

  return (
    <Card className="bg-gradient-to-br from-brand-700 to-brand-800 text-white">
      <p className="text-sm text-brand-100">{title ?? t("referralId")}</p>
      <div className="mt-1 flex items-center gap-2">
        <p className="font-mono text-2xl font-extrabold tracking-wider text-sun-300">{code}</p>
        <button onClick={() => { navigator.clipboard.writeText(code); toast("Copied"); }} className="rounded-lg p-1.5 hover:bg-white/10" aria-label="Copy code"><Copy className="h-4 w-4" /></button>
      </div>
      {link && (
        <div className="mt-4 flex items-center gap-4">
          <div className="rounded-xl bg-white p-2"><QRCodeSVG value={link} size={112} /></div>
          <div className="text-sm text-brand-100">
            <p>Customers can scan this QR to join with your referral.</p>
            <button onClick={share} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-sun-400 px-3 py-2 font-semibold text-brand-900 hover:bg-sun-300">
              <Share2 className="h-4 w-4" /> Share invite
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}
