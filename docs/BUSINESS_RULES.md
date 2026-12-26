# Mana Family Mart: business rules for the UI

Source: *Mana Family Mart Business Plan v1.0* (English and Telugu), 22 Dec 2026.
That plan is the baseline for website requirements; where older drafts disagree, it wins.
Numbers marked **illustrative** are examples, not rules. Don't hardcode them; make them admin settings.

## Brand

| | English | Telugu |
|---|---|---|
| Name | Mana Family Mart | మన ఫ్యామిలీ మార్ట్ |
| Short mark | MANA | మన మార్ట్ |
| Tagline | Together we buy. Together we save. | కలిసి కొనుగోలు చేద్దాం. కలిసి ఆదా చేద్దాం. |
| One-liner | A community-led grocery and wholesale commerce platform for villages, towns and growing local markets. | గ్రామాలు, పట్టణాలు మరియు ప్రాంతీయ మార్కెట్ల కోసం సమూహ ఆధారిత కిరాణా, హోల్‌సేల్ వ్యాపార వేదిక. |
| Pillars | Households • Wholesale • Local distribution | కుటుంబాలు • హోల్‌సేల్ కొనుగోలు • స్థానిక పంపిణీ |

Visual style of the plan: deep green `#124D3A` (primary), light mint `#E6F0E8` (cards), cream `#FAF6EE` (background),
accents of wheat `#E9C98F`, turmeric `#D9A441`, chilli/orange `#DE8F4A` and terracotta `#C4622D` (warnings).
Illustration motif: a basket holding rice, dal and oil, with small houses on either side.
The site must be **mobile-first and bilingual (Telugu + English)**.

## Welcome kit (membership entry)

- ₹2,000 grocery kit with about 25–30 everyday items. It is a **bundle of groceries, not a membership fee**.
- Flow: Registration → kit order → verified payment → membership activated, with a unique member ID.
- What a kit could contain (**illustrative**; final SKUs, brands and weights are still open):
  - Grains & flour / ధాన్యాలు: rice, wheat flour, rava, poha (బియ్యం, గోధుమపిండి, రవ్వ, అటుకులు)
  - Pulses / పప్పులు: toor, moong, chana, urad dal (కంది, పెసర, శనగ, మినప పప్పు)
  - Cooking essentials / వంట సామగ్రి: oil, sugar, salt, jaggery (వంటనూనె, చక్కెర, ఉప్పు, బెల్లం)
  - Spices / మసాలాలు: turmeric, chilli, coriander, cumin, mustard (పసుపు, కారం, ధనియాలు, జీలకర్ర, ఆవాలు)
- ⚠️ The founder wants the kit to be compulsory, but that is **on hold until a lawyer reviews it**. The UI should support a voluntary kit and keep "kit required to join" behind an admin switch that is OFF by default.

## Repeat orders

- **No minimum** order value or quantity after the first kit ("₹0 repeat minimum").
- No monthly purchase is required to stay a member. Never show "buy X to keep your membership".

## Order window and schedule

- For the first 2–3 months, orders are taken **Fri, Sat and Sun** only (3-day window).
- Mon–Thu are flexible; the admin sets cutoff times, procurement days, batch capacity and delivery dates.
- **Show customers the schedule (window, cutoff, estimated delivery) before checkout.**
- When the window is closed, the UI should say so and show when the next window opens.

## Payments (manual UPI)

1. Order created: unique order ID with items, delivery fee and a tax breakdown.
2. Customer pays the verified **business UPI QR** and submits the UTR/transaction reference, with optional proof (screenshot).
3. Admin checks the bank credit, amount and reference. **Reject mismatches and duplicate references.**
4. Mark verified, then issue an invoice/receipt; log cancellations, shortages and refunds.
- Payment proofs must be stored **privately**.
- Only verified-paid orders go into a purchase batch.

## Delivery

Three options (show all three at checkout):

| Option | EN | TE |
|---|---|---|
| Doorstep | Home delivery by local vehicle/partner | డోర్ డెలివరీ: కస్టమర్ ఇంటికి |
| Collection | Scheduled pickup at village distribution point | కలెక్షన్ సెంటర్: గ్రామ స్టాక్ పాయింట్ |
| Shop pickup | Collect from a local retail partner shop | షాప్ పికప్: స్థానిక భాగస్వామి షాప్ |

Fees that are confirmed so far:
- Order of ₹1,500 → ₹60 doorstep fee (the one stated example)
- Order of **₹2,399 or more → free doorstep delivery**
- All other amounts and pickup fees are **not decided yet**. Keep them configurable in admin settings (`delivery_fee`, `free_delivery_above` already exist). Don't work out fee bands from the one example.

## Shopping credits (customer rewards)

- 10% of the **actual distributable margin** on the first completed welcome kit, then 6% on later orders.
  They are *not* a percentage of the order price. Example: a ₹350 margin gives ₹35 on the kit or ₹21 on a repeat order.
- Credits are issued **only after delivery and reconciliation**. They can be **redeemed on future orders only, never withdrawn as cash**.
- The ledger tracks earned, redeemed, reversed and expired credits (the expiry policy is still open).
- Never present credits as guaranteed savings or earnings.

## Referral / multi-level commission: keep it OFF

- The founder proposed 5 levels (5% / 3% / 2% / 1% / 0.5% of distributable margin, 11.5% in total), a ₹1,000 cumulative monthly personal-purchase rule to qualify, and a 2% reward for introducing about 50 members.
- **None of this is approved.** The plan says: don't activate it, don't market it and don't pay it out until direct-selling counsel clears it (Consumer Protection (Direct Selling) Rules, 2021).
- UI rules that follow:
  - Recruitment-linked commission features are disabled by default and hidden from customers.
  - No "earn by recruiting" messaging and no income claims.
  - Voluntary invite attribution (who invited whom) is fine to record.
  - Local coordinators may be paid for **real services** (packing, delivery, pickup coordination), documented separately.
- Current code to review against this: `ReferralCard.tsx`, `admin/commissions`, the product `commissionEligible` flag.

## Location hierarchy

State → District → Mandal → Village → Ward → Household
(రాష్ట్రం → జిల్లా → మండలం → గ్రామం → వార్డు → కుటుంబం)

- Orders are grouped by SKU, quantity, ward, village and batch so management can place bulk supplier orders.
- Example (**illustrative**): 10 wards × 50 families = 500 potential orders.
- Initial sourcing idea: Afzal Gunj wholesale market, Hyderabad. Expansion starts in Telangana.

## Portals and roles (target scope)

| Portal | Functions |
|---|---|
| Customer / member | Account, location, welcome kit, catalogue, search, cart, delivery, UPI verification, orders, credit ledger |
| Admin (super admin) | Pricing, membership, villages, roles, order batches, refunds, reports, configurable schedule |
| Procurement / supplier | Wholesale quotes, purchase orders, suppliers, receiving, stock, costs |
| Ward / local ops | Assigned orders, pickup coordination, packing, delivery confirmation |
| Finance & support | Bank reconciliation, invoices, refunds, credits, expenses, complaint tickets, audit trail |
| Future partner | Listings, stock, batches, quality, settlements (later phase) |

## Fulfilment pipeline (statuses to reflect)

Accept order → verify payment → consolidate & negotiate → procure & receive → quality check & pack
(qty, expiry, labels, batch; replace or refund shortages) → dispatch & reconcile (proof of delivery, invoice, returns).

## Things the site must show (consumer protection)

- Seller identity, prices, delivery fees, return/refund terms, complaint contacts and a working grievance mechanism.
- Packaged goods: net quantity, MRP, manufacturer/packer and expiry/best-before where required.
- An FSSAI licence/registration number once it is obtained.
- **No fake metrics, reviews, member counts or dummy checkout.** Long-term targets (10,000 members, 100 suppliers,
  10 villages) are aspirations and must not be shown as current figures.
- "Mana Family Mart" is a working brand; trademark not yet verified. Don't imply affiliation with other retailers.

## Roadmap (for future UI phases)

1. Grocery pilot (kit, individual orders, manual UPI, bulk buying, pickup), starting with about 50 households in one village/ward
2. Repeat commerce (ordering cycles, wider range, credits)
3. Local stock points (when demand reaches about 100 families)
4. Multi-category partners (clothing, electronics, mobiles, appliances, furniture, personal care, education, agriculture, local services)
5. Rural production units (pulses, flour, spices packing)

## Customer acquisition channels (for marketing copy)

Village meetings · WhatsApp groups (catalogue and order windows) · local shops and women's groups · product demos showing quality, weights and real invoices.
