"use client";
import { GoogleLogin } from "@react-oauth/google";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/Logo";
import { LangToggle } from "@/components/Header";
import { Card, useToast } from "@/components/ui";
import { homeFor, REF_KEY, useAuth } from "@/lib/auth";
import { useLang } from "@/lib/i18n";

export default function LoginPage() {
  const { user, loginWithGoogle } = useAuth();
  const { t } = useLang();
  const toast = useToast();
  const router = useRouter();
  const [ref, setRef] = useState<string | null>(null);

  const next = () => {
    const n = new URLSearchParams(window.location.search).get("next");
    return n && n.startsWith("/") && !n.startsWith("//") ? n : null;
  };

  useEffect(() => {
    setRef(localStorage.getItem(REF_KEY));
    if (user) router.replace(next() || homeFor(user.role));
  }, [user, router]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
      <Card className="w-full max-w-sm text-center">
        <div className="flex justify-end"><LangToggle /></div>
        <LogoMark className="mx-auto h-16 w-16" />
        <h1 className="mt-4 text-2xl font-extrabold text-brand-800">FAMILY <span className="text-sun-500">MART</span></h1>
        <p className="mt-1 text-sm text-gray-600">{t("tagline")}</p>
        {ref && <p className="mt-4 rounded-xl bg-sun-100 px-3 py-2 text-sm">Referral code <b>{ref}</b> will be applied</p>}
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
        <p className="mt-6 text-xs text-gray-500">Sign in securely with your Google account. Mobile OTP login is coming soon.</p>
      </Card>
    </div>
  );
}
