"use client";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { useLang } from "@/lib/i18n";
import type { Role } from "@/lib/types";
import { Button, Empty, Spinner } from "./ui";

/** Gate a page on login (and optionally on roles; SUPER_ADMIN always allowed) */
export function RequireAuth({ roles, children }: { roles?: Role[]; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const { t } = useLang();
  if (loading) return <Spinner />;
  if (!user)
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <Empty title={t("loginToContinue")}>
          <Link href="/login"><Button>{t("login")}</Button></Link>
        </Empty>
      </div>
    );
  if (roles && user.role !== "SUPER_ADMIN" && !roles.includes(user.role))
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <Empty title="You don't have access to this page">
          <Link href="/"><Button variant="outline">Go home</Button></Link>
        </Empty>
      </div>
    );
  return <>{children}</>;
}
