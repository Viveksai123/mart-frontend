"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { HeartHandshake } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { Button, Card, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { REF_KEY, useAuth } from "@/lib/auth";

/** Referral QR landing: stores the code, then sends the visitor to sign up */
export default function ReferralPage() {
  const { code } = useParams<{ code: string }>();
  const { user } = useAuth();
  const { L } = useLang();
  const [ref, setRef] = useState<{ name: string } | null | false>(null);

  useEffect(() => {
    api<{ name: string }>(`/users/referral/${code}`)
      .then((r) => {
        setRef(r);
        localStorage.setItem(REF_KEY, code.toUpperCase());
      })
      .catch(() => setRef(false));
  }, [code]);

  if (ref === null) return <Spinner />;
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="text-center">
        <HeartHandshake className="mx-auto h-12 w-12 text-sun-500" />
        {ref ? (
          <>
            <h1 className="mt-3 text-xl font-bold text-brand-900">{L(`${ref.name} invited you to Mana Family Mart`, `${ref.name} మిమ్మల్ని మన ఫ్యామిలీ మార్ట్‌కు ఆహ్వానించారు`)}</h1>
            <p className="mt-2 text-sm text-gray-600">{L("Together we buy. Together we save. Families in your village order together and get groceries delivered locally.", "కలిసి కొనుగోలు చేద్దాం. కలిసి ఆదా చేద్దాం. మీ గ్రామ కుటుంబాలు కలిసి ఆర్డర్ చేసి స్థానికంగా సరుకులు పొందుతాయి.")}</p>
            {user ? (
              <p className="mt-4 text-sm text-gray-500">{L("You are already registered. Happy shopping!", "మీరు ఇప్పటికే నమోదు అయ్యారు. హ్యాపీ షాపింగ్!")}</p>
            ) : (
              <p className="mt-4 rounded-xl bg-sun-100 px-3 py-2 text-sm text-[#6b4a12]">{L(`After you sign in, ${ref.name} will show as “Referred by” in your community.`, `లాగిన్ అయిన తర్వాత, మీ సమూహంలో “ఆహ్వానించినవారు”గా ${ref.name} కనిపిస్తారు.`)}</p>
            )}
            <Link href={user ? "/products" : "/login"}><Button size="lg" className="mt-5 w-full">{user ? L("Start shopping", "షాపింగ్ ప్రారంభించండి") : L("Join with Google", "Google తో చేరండి")}</Button></Link>
          </>
        ) : (
          <>
            <h1 className="mt-3 text-xl font-bold">{L("This invite link is not valid", "ఈ ఆహ్వాన లింక్ చెల్లదు")}</h1>
            <Link href="/"><Button variant="outline" className="mt-4">Go to home</Button></Link>
          </>
        )}
      </Card>
    </div>
  );
}
