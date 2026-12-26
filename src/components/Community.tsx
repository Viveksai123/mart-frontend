"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { HeartHandshake, MapPin, ShoppingBag, Users } from "lucide-react";
import { api } from "@/lib/api";
import { date } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { Card, cx } from "./ui";

export interface CommunityData {
  referredBy: { name: string; referralCode: string; village?: string | null } | null;
  total: number;
  ordered: number;
  members: { id: string; name: string; village?: string | null; joinedAt: string; hasOrdered: boolean }[];
}

export function useCommunity() {
  const [data, setData] = useState<CommunityData | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => { api<CommunityData>("/users/me/community").then(setData).catch(() => setError(true)); }, []);
  return { data, error };
}

/** "Referred by" – who brought this family into Mana Family Mart */
export function ReferredByCard({ data, className }: { data: CommunityData | null; className?: string }) {
  const { L } = useLang();
  const by = data?.referredBy;
  return (
    <Card className={cx("border-sun-300 bg-sun-100", className)}>
      <div className="flex items-center gap-2 text-[#6b4a12]">
        <HeartHandshake className="h-5 w-5" />
        <p className="text-sm font-bold uppercase tracking-wide">{L("Referred by", "మిమ్మల్ని ఆహ్వానించినవారు")}</p>
      </div>
      {!data ? <p className="mt-3 text-sm text-gray-500">…</p> : by ? (
        <div className="mt-3 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-800 text-lg font-bold text-sun-300">{by.name[0]}</span>
          <div>
            <p className="text-lg font-bold text-brand-900">{by.name}</p>
            <p className="text-xs text-gray-600">
              {L("Invite code", "ఆహ్వాన కోడ్")} <span className="font-mono font-semibold">{by.referralCode}</span>
              {by.village && <> · <MapPin className="inline h-3 w-3" /> {by.village}</>}
            </p>
          </div>
        </div>
      ) : (
        <p className="mt-3 text-sm text-gray-700">{L("You joined directly – no one invited you.", "మీరు నేరుగా చేరారు – ఎవరూ ఆహ్వానించలేదు.")}</p>
      )}
    </Card>
  );
}

export function CommunityStats({ data }: { data: CommunityData | null }) {
  const { L } = useLang();
  const items = [
    { icon: Users, value: data?.total ?? "–", label: L("Families you invited", "మీరు ఆహ్వానించిన కుటుంబాలు") },
    { icon: ShoppingBag, value: data?.ordered ?? "–", label: L("Have placed an order", "ఆర్డర్ చేసినవారు") },
  ];
  return (
    <div className="grid grid-cols-2 gap-3">
      {items.map(({ icon: Icon, value, label }) => (
        <Card key={label} className="text-center">
          <Icon className="mx-auto h-6 w-6 text-brand-600" />
          <p className="mt-1 text-3xl font-extrabold text-brand-800">{value}</p>
          <p className="text-xs text-gray-600">{label}</p>
        </Card>
      ))}
    </div>
  );
}

export function CommunityMembers({ data, limit }: { data: CommunityData | null; limit?: number }) {
  const { L } = useLang();
  if (!data) return null;
  const list = limit ? data.members.slice(0, limit) : data.members;
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-bold text-brand-900"><Users className="h-5 w-5" /> {L("Families in your community", "మీ సమూహంలోని కుటుంబాలు")}</h2>
        {limit && data.members.length > limit && <Link href="/community" className="text-sm font-semibold text-brand-700 hover:underline">{L("See all", "అన్నీ చూడండి")} →</Link>}
      </div>
      {list.length === 0 ? (
        <p className="rounded-xl bg-brand-50 p-4 text-sm text-brand-900">
          {L("No one has joined with your code yet. Share it on WhatsApp with your neighbours to start your community.",
            "మీ కోడ్‌తో ఇంకా ఎవరూ చేరలేదు. మీ సమూహం ప్రారంభించడానికి WhatsApp లో పొరుగువారికి పంపండి.")}
        </p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {list.map((m) => (
            <li key={m.id} className="flex items-center gap-3 py-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700">{m.name[0]}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{m.name}</p>
                <p className="text-xs text-gray-500">{m.village ? `${m.village} · ` : ""}{L("Joined", "చేరిన తేదీ")} {date(m.joinedAt)}</p>
              </div>
              <span className={cx("rounded-full px-2 py-0.5 text-xs font-semibold", m.hasOrdered ? "bg-brand-100 text-brand-800" : "bg-gray-100 text-gray-600")}>
                {m.hasOrdered ? L("Ordering", "ఆర్డర్ చేస్తున్నారు") : L("New", "కొత్తవారు")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
