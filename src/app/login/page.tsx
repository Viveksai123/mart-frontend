"use client";
import { GoogleLogin } from "@react-oauth/google";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { HeartHandshake } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { LangToggle } from "@/components/Header";
import { Button, Card, Input, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { homeFor, useAuth } from "@/lib/auth";
import { clearStoredRef, getStoredRef, isValidCode, normalizeCode, safePath, storeRef } from "@/lib/deeplink";
import { useLang } from "@/lib/i18n";

export default function LoginPage() {
  const { user, loginWithGoogle } = useAuth();
  const { t, L } = useLang();
  const toast = useToast();
  const router = useRouter();
  const [ref, setRef] = useState<{ code: string; name?: string } | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [showCode, setShowCode] = useState(false);

  const next = () => safePath(new URLSearchParams(window.location.search).get("next"));

  const lookup = async (code: string) => {
    try {
      const r = await api<{ name: string }>(`/users/referral/${encodeURIComponent(code)}`);
      setRef({ code, name: r.name });
      return true;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    const code = getStoredRef();
    if (code) lookup(code).then((ok) => { if (!ok) { clearStoredRef(); setRef(null); } });
  }, []);

  useEffect(() => {
    if (user) router.replace(next() || homeFor(user.role));
  }, [user, router]);

  const applyCode = async () => {
    const code = normalizeCode(codeInput);
    if (!isValidCode(code) || !(await lookup(code))) return toast(L("Invite code not found", "ఆహ్వాన కోడ్ కనబడలేదు"), "error");
    storeRef(code);
    setShowCode(false);
  };

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
      <Card className="w-full max-w-sm text-center">
        <div className="flex justify-end"><LangToggle /></div>
        <LogoMark className="mx-auto h-16 w-16" />
        <h1 className="mt-4 text-2xl font-semibold text-brand-800">{t("brand")}</h1>
        <p className="mt-1 text-sm font-semibold text-gray-700">{t("tagline")}</p>

        {ref ? (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-sun-100 px-3 py-2 text-left text-sm text-[#6b4a12]">
            <HeartHandshake className="h-5 w-5 shrink-0" />
            <span>{L(`Invited by ${ref.name ?? ref.code}`, `${ref.name ?? ref.code} ఆహ్వానించారు`)} · <span className="font-mono">{ref.code}</span></span>
            <button className="ml-auto text-xs underline" onClick={() => { clearStoredRef(); setRef(null); }}>{L("Remove", "తొలగించు")}</button>
          </div>
        ) : showCode ? (
          <div className="mt-4 flex gap-2">
            <Input value={codeInput} onChange={(e) => setCodeInput(e.target.value.toUpperCase())} placeholder="FMXXXXXX" aria-label={L("Invite code", "ఆహ్వాన కోడ్")} maxLength={20} />
            <Button variant="outline" onClick={applyCode} disabled={codeInput.trim().length < 4}>{L("Apply", "వర్తింపు")}</Button>
          </div>
        ) : (
          <button className="mt-4 text-sm font-semibold text-brand-700 underline" onClick={() => setShowCode(true)}>{L("Have an invite code?", "ఆహ్వాన కోడ్ ఉందా?")}</button>
        )}

        <div className="mt-6 flex justify-center">
          <GoogleLogin
            onSuccess={async (res) => {
              if (!res.credential) return toast("Google sign-in failed", "error");
              try {
                const u = await loginWithGoogle(res.credential);
                toast(`Welcome, ${u.name.split(" ")[0]}!`);
                router.replace(next() || homeFor(u.role));
              } catch (e) {
                toast((e as Error).message, "error");
              }
            }}
            onError={() => toast("Google sign-in was cancelled or failed", "error")}
            text="continue_with"
            shape="pill"
            size="large"
          />
        </div>
        <p className="mt-6 text-xs text-gray-500">
          {L("Sign in with your Google account for now. Login with your mobile number (OTP) is coming – your account and community will stay the same.",
            "ప్రస్తుతం Google ఖాతాతో లాగిన్ అవ్వండి. త్వరలో మొబైల్ నంబర్ (OTP) లాగిన్ వస్తుంది – మీ ఖాతా, సమూహం అలాగే ఉంటాయి.")}
        </p>
      </Card>
    </div>
  );
}
