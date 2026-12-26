"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { HeartHandshake } from "lucide-react";
import { useCommunity } from "@/components/Community";
import { Button, Card, Spinner, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { normalizeCode, safePath, storeRef } from "@/lib/deeplink";
import { useLang } from "@/lib/i18n";

/** Invite deep link: /r/CODE[?to=/path] – remembers the code, shows who invited you, then continues */
export default function ReferralPage() {
  const { code: raw } = useParams<{ code: string }>();
  const code = normalizeCode(decodeURIComponent(raw));
  const { user, loading } = useAuth();
  const { L } = useLang();
  const router = useRouter();
  const [ref, setRef] = useState<{ name: string } | null | false>(null);
  const [to, setTo] = useState("/");

  useEffect(() => {
    setTo(safePath(new URLSearchParams(window.location.search).get("to")) ?? "/");
    api<{ name: string }>(`/users/referral/${encodeURIComponent(code)}`)
      .then((r) => { setRef(r); storeRef(code); })
      .catch(() => setRef(false));
  }, [code]);

  if (ref === null || loading) return <Spinner />;
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="text-center">
        <HeartHandshake className="mx-auto h-12 w-12 text-sun-500" />
        {ref ? (
          <>
            <h1 className="mt-3 text-xl font-semibold tracking-tight text-gray-900">{L(`${ref.name} invited you to Mana Family Mart`, `${ref.name} మిమ్మల్ని మన ఫ్యామిలీ మార్ట్‌కు ఆహ్వానించారు`)}</h1>
            <p className="mt-2 text-sm text-gray-600">{L("Together we buy. Together we save. Families in your village order together and get groceries delivered locally.", "కలిసి కొనుగోలు చేద్దాం. కలిసి ఆదా చేద్దాం. మీ గ్రామ కుటుంబాలు కలిసి ఆర్డర్ చేసి స్థానికంగా సరుకులు పొందుతాయి.")}</p>
            {user ? <SignedIn code={code} name={ref.name} to={to} /> : (
              <>
                <p className="mt-4 rounded-xl bg-sun-100 px-3 py-2 text-sm text-[#6b4a12]">{L(`After you sign in, ${ref.name} will show as “Referred by” in your community.`, `లాగిన్ అయిన తర్వాత, మీ సమూహంలో “ఆహ్వానించినవారు”గా ${ref.name} కనిపిస్తారు.`)}</p>
                <Link href={`/login?next=${encodeURIComponent(to)}`}><Button size="lg" className="mt-5 w-full">{L("Join with Google", "Google తో చేరండి")}</Button></Link>
                <button className="mt-3 text-sm text-brand-700 underline" onClick={() => router.push(to)}>{L("Look around first", "ముందు చూడండి")}</button>
              </>
            )}
          </>
        ) : (
          <>
            <h1 className="mt-3 text-xl font-semibold">{L("This invite link is not valid", "ఈ ఆహ్వాన లింక్ చెల్లదు")}</h1>
            <Link href="/"><Button variant="outline" className="mt-4">{L("Go to home", "హోమ్‌కు వెళ్లండి")}</Button></Link>
          </>
        )}
      </Card>
    </div>
  );
}

/** Already signed in: offer to save the referrer if none is set yet */
function SignedIn({ code, name, to }: { code: string; name: string; to: string }) {
  const { user } = useAuth();
  const { data } = useCommunity();
  const { L } = useLang();
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const own = user?.referralCode === code;

  const save = async () => {
    setBusy(true);
    try {
      await api("/auth/me/referrer", { body: { code } });
      toast(L(`${name} saved as your referrer`, `${name} మిమ్మల్ని ఆహ్వానించినవారుగా సేవ్ అయ్యారు`));
      router.push("/community");
    } catch (e) {
      toast((e as Error).message, "error");
      setBusy(false);
    }
  };

  if (!data) return <Spinner />;
  return (
    <div className="mt-4 space-y-3">
      {own ? <p className="text-sm text-gray-600">{L("This is your own invite link. Share it with other families!", "ఇది మీ స్వంత ఆహ్వాన లింక్. ఇతర కుటుంబాలతో పంచుకోండి!")}</p>
        : data.referredBy ? <p className="text-sm text-gray-600">{L(`You are already in ${data.referredBy.name}'s community.`, `మీరు ఇప్పటికే ${data.referredBy.name} సమూహంలో ఉన్నారు.`)}</p>
        : <Button size="lg" className="w-full" loading={busy} onClick={save}>{L(`Save ${name} as my referrer`, `${name} ను నన్ను ఆహ్వానించినవారుగా సేవ్ చేయండి`)}</Button>}
      <Button variant="outline" className="w-full" onClick={() => router.push(to)}>{L("Continue shopping", "షాపింగ్ కొనసాగించండి")}</Button>
    </div>
  );
}
