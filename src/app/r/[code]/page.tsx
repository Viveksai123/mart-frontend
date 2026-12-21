"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Gift } from "lucide-react";
import { Button, Card, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { REF_KEY, useAuth } from "@/lib/auth";

/** Referral QR landing: stores the code, then sends the visitor to sign up */
export default function ReferralPage() {
  const { code } = useParams<{ code: string }>();
  const { user } = useAuth();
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
        <Gift className="mx-auto h-12 w-12 text-sun-500" />
        {ref ? (
          <>
            <h1 className="mt-3 text-xl font-bold text-brand-900">{ref.name} invited you to FAMILY MART</h1>
            <p className="mt-2 text-sm text-gray-600">Quality groceries at fair prices, delivered to your village.</p>
            {user ? (
              <p className="mt-4 text-sm text-gray-500">You are already registered. Happy shopping!</p>
            ) : null}
            <Link href={user ? "/products" : "/login"}><Button size="lg" className="mt-5 w-full">{user ? "Start shopping" : "Join with Google"}</Button></Link>
          </>
        ) : (
          <>
            <h1 className="mt-3 text-xl font-bold">Invalid referral link</h1>
            <Link href="/"><Button variant="outline" className="mt-4">Go to home</Button></Link>
          </>
        )}
      </Card>
    </div>
  );
}
