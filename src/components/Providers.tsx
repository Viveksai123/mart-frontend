"use client";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { AuthProvider } from "@/lib/auth";
import { CartProvider } from "@/lib/cart";
import { LangProvider } from "@/lib/i18n";
import { ReferralCapture } from "./ReferralCapture";
import { ToastProvider } from "./ui";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""}>
      <LangProvider>
        <ToastProvider>
          <AuthProvider>
            <ReferralCapture />
            <CartProvider>{children}</CartProvider>
          </AuthProvider>
        </ToastProvider>
      </LangProvider>
    </GoogleOAuthProvider>
  );
}
