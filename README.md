# FAMILY MART – Web App

Next.js 16 (App Router) + Tailwind CSS 4. Mobile-first, English / Telugu, green-white-yellow theme.

## Run

```bash
npm install
npm run dev      # http://localhost:3000  (backend must be running on :4000)
```

`.env.local` holds `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (see `.env.example`).

## Folder structure

```
src/
  app/
    page.tsx                 home
    products/                shop + search + categories
    cart/  checkout/         cart, address, coupon, loyalty points, UPI / COD
    orders/ orders/[id]/     history, tracking, UPI QR payment, printable invoice, return/complaint
    login/                   Google sign-in
    r/[code]/                referral QR landing page
    account/                 profile, referral ID + QR, points, complaints
    groups/ groups/[id]/     village group orders, bulk list, savings, family bills
    associate/               sales associate: targets, customers, commissions, payouts
    delivery/                delivery partner: my deliveries, mark delivered
    admin/                   staff panel (menu filtered by role)
      orders products inventory deliveries users commissions support coupons locations settings audit
  components/                UI kit, header/nav, product card, UPI pay, tracker, referral card
  lib/                       api client, auth, cart, i18n (en/te), formatters, types
```

## Where each role lands after login

| Role | Page |
|---|---|
| Super Admin, District/Mandal/Village Coordinator, Warehouse, Accounts | `/admin` (menu items depend on role) |
| Sales Associate | `/associate` |
| Delivery Partner | `/delivery` |
| Customer | `/` |

## Deploy (Vercel) – after the backend is live

1. Push this folder to its own GitHub repo (`.env.local` is git-ignored).
2. Vercel → **Add New → Project** → import the repo (framework auto-detected: Next.js). Use the project name you put in the backend's `FRONTEND_URL`.
3. **Environment Variables** (before the first deploy – they are baked in at build time):
   - `NEXT_PUBLIC_API_URL` = `https://<your-backend>.onrender.com/api`
   - `NEXT_PUBLIC_GOOGLE_CLIENT_ID` = your Google client ID
   The build stops with a clear message if either is missing, points to localhost, or isn't https.
4. Deploy. Changing an env var later → **Redeploy**.
5. **Google Cloud Console** → APIs & Services → Credentials → your OAuth client → **Authorized JavaScript origins**: add `https://familymart.vercel.app` (and any custom domain). Without this the Google button fails with `origin_mismatch`.
6. If the Vercel URL differs from what you put in the backend's `FRONTEND_URL`, update it there and redeploy the backend.
