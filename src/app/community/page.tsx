"use client";
import Link from "next/link";
import { ArrowRight, Info, UsersRound } from "lucide-react";
import { CommunityMembers, CommunityStats, ReferredByCard, useCommunity } from "@/components/Community";
import { ReferralCard } from "@/components/ReferralCard";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useLang } from "@/lib/i18n";

function CommunityInner() {
  const { user } = useAuth();
  const { L } = useLang();
  const { data, error, reload } = useCommunity();

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">{L("My Community", "నా సమూహం")}</h1>
        <p className="text-sm text-gray-600">
          {L("Mana Family Mart works because families buy together. See who invited you, invite others and follow your community here.",
            "కుటుంబాలు కలిసి కొనడం వల్లే మన ఫ్యామిలీ మార్ట్ పనిచేస్తుంది. మిమ్మల్ని ఎవరు ఆహ్వానించారో, మీరు ఎవరిని ఆహ్వానించారో ఇక్కడ చూడండి.")}
        </p>
      </div>
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{L("Could not load your community. Please try again.", "మీ సమూహం లోడ్ కాలేదు. మళ్లీ ప్రయత్నించండి.")}</p>}

      <div className="grid gap-4 md:grid-cols-[1fr_1.2fr]">
        <div className="space-y-4">
          <ReferredByCard data={data} onSaved={reload} />
          <CommunityStats data={data} />
        </div>
        <ReferralCard code={user!.referralCode} />
      </div>

      <CommunityMembers data={data} />

      <Link href="/groups">
        <Card className="flex items-center gap-4 transition hover:border-brand-500">
          <UsersRound className="h-10 w-10 shrink-0 text-brand-600" />
          <div className="flex-1">
            <p className="font-semibold tracking-tight text-gray-900">{L("Order together with your ward", "మీ వార్డుతో కలిసి ఆర్డర్ చేయండి")}</p>
            <p className="text-sm text-gray-600">{L("Join a group order in your village – delivered together, no per-family delivery fee.", "మీ గ్రామ గ్రూప్ ఆర్డర్‌లో చేరండి – అందరికీ కలిపి డెలివరీ, ఒక్కో కుటుంబానికి డెలివరీ ఛార్జీ లేదు.")}</p>
          </div>
          <ArrowRight className="h-5 w-5 text-brand-700" />
        </Card>
      </Link>

      <p className="flex items-start gap-2 text-xs text-gray-500">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        {L("Inviting is voluntary and helps organise local deliveries. Membership never requires a minimum monthly purchase.",
          "ఆహ్వానించడం స్వచ్ఛందం; స్థానిక డెలివరీలను నిర్వహించడానికి సహాయపడుతుంది. సభ్యత్వానికి నెలవారీ కనీస కొనుగోలు అవసరం లేదు.")}
      </p>
    </div>
  );
}

export default function CommunityPage() {
  return <RequireAuth><CommunityInner /></RequireAuth>;
}
