"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, tokenStore } from "./api";
import { clearStoredRef, getStoredRef, REF_KEY } from "./deeplink";
import type { Role, User } from "./types";

interface AuthCtx {
  user: User | null;
  loading: boolean;
  loginWithGoogle: (credential: string) => Promise<User>;
  logout: () => void;
  refresh: () => Promise<void>;
  setUser: (u: User) => void;
}

const Ctx = createContext<AuthCtx>(null as never);
export { REF_KEY };

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!tokenStore.get()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      setUser(await api<User>("/auth/me"));
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const onLogout = () => setUser(null);
    window.addEventListener("fm:logout", onLogout);
    return () => window.removeEventListener("fm:logout", onLogout);
  }, [refresh]);

  const loginWithGoogle = async (credential: string) => {
    const referralCode = getStoredRef() || undefined;
    const res = await api<{ token: string; user: User }>("/auth/google", { body: { credential, referralCode } });
    tokenStore.set(res.token);
    // keep the code if this was an existing account without a referrer – /r/CODE can still offer to save it
    clearStoredRef();
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    tokenStore.clear();
    setUser(null);
    window.location.assign(window.location.origin + "/"); // full reload clears all client state
  };

  return <Ctx.Provider value={{ user, loading, loginWithGoogle, logout, refresh, setUser }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

export const STAFF: Role[] = ["SUPER_ADMIN", "DISTRICT_MANAGER", "MANDAL_COORDINATOR", "VILLAGE_COORDINATOR", "WAREHOUSE_MANAGER", "ACCOUNTS_MANAGER"];

/** Where each role lands after login */
export function homeFor(role: Role): string {
  if (STAFF.includes(role)) return "/admin";
  if (role === "SALES_ASSOCIATE") return "/associate";
  if (role === "DELIVERY_PARTNER") return "/delivery";
  return "/";
}

export const can = (role: Role | undefined, ...roles: Role[]) => !!role && (role === "SUPER_ADMIN" || roles.includes(role));
