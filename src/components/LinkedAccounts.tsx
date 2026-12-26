"use client";
import { useEffect, useState } from "react";
import { Mail, Smartphone } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLang } from "@/lib/i18n";
import type { Identity } from "@/lib/types";
import { Badge, Button, Card, Input, useToast } from "./ui";

/**
 * How you sign in. Today: Google (email). The mobile number is linked now so that when
 * phone OTP login arrives, the same account – orders, credits, community – opens with it.
 */
export function LinkedAccounts() {
  const { refresh } = useAuth();
  const { L } = useLang();
  const toast = useToast();
  const [ids, setIds] = useState<Identity[] | null>(null);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { api<Identity[]>("/auth/me/identities").then(setIds).catch(() => setIds([])); }, []);

  const link = async () => {
    setBusy(true);
    try {
      setIds(await api<Identity[]>("/auth/me/phone", { body: { phone } }));
      setPhone("");
      refresh();
      toast(L("Mobile number linked", "మొబైల్ నంబర్ లింక్ అయింది"));
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  if (!ids) return null;
  const email = ids.find((i) => i.provider === "EMAIL");
  const mobile = ids.find((i) => i.provider === "PHONE");
  return (
    <Card>
      <h2 className="font-semibold">{L("Sign-in & linked accounts", "లాగిన్ & లింక్ చేసిన ఖాతాలు")}</h2>
      <p className="mt-1 text-xs text-gray-600">{L("Your orders, credits and community stay with this one account whichever way you sign in.", "మీరు ఏ విధంగా లాగిన్ అయినా మీ ఆర్డర్లు, క్రెడిట్లు, సమూహం ఈ ఒకే ఖాతాలో ఉంటాయి.")}</p>
      <ul className="mt-3 space-y-2 text-sm">
        <li className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
          <Mail className="h-5 w-5 text-brand-700" />
          <span className="flex-1"><b className="block">Google · {L("email", "ఈమెయిల్")}</b><span className="text-gray-600">{email?.identifier}</span></span>
          <Badge color="green">{L("Active login", "ప్రస్తుత లాగిన్")}</Badge>
        </li>
        <li className="flex flex-wrap items-center gap-3 rounded-xl bg-gray-50 p-3">
          <Smartphone className="h-5 w-5 text-brand-700" />
          <span className="flex-1"><b className="block">{L("Mobile number", "మొబైల్ నంబర్")}</b>
            <span className="text-gray-600">{mobile ? mobile.identifier : L("Not linked yet", "ఇంకా లింక్ చేయలేదు")}</span></span>
          <Badge color="yellow">{mobile?.verified ? L("Verified", "ధృవీకరించబడింది") : L("OTP login coming soon", "OTP లాగిన్ త్వరలో")}</Badge>
        </li>
      </ul>
      {!mobile?.verified && (
        <div className="mt-3 flex gap-2">
          <Input value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} placeholder={mobile ? L("Change mobile number", "మొబైల్ నంబర్ మార్చండి") : L("10-digit mobile number", "10 అంకెల మొబైల్ నంబర్")} inputMode="numeric" maxLength={10} aria-label={L("Mobile number", "మొబైల్ నంబర్")} />
          <Button onClick={link} loading={busy} disabled={!/^[6-9]\d{9}$/.test(phone)}>{mobile ? L("Update", "మార్చు") : L("Link", "లింక్")}</Button>
        </div>
      )}
    </Card>
  );
}
