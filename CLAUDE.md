# Diary Saha's Happy Leaf Nursery

D2C plant nursery in Tiruchirappalli. Next.js (App Router) + Tailwind CSS + Lucide Icons + Supabase.

## Brand

- Name: **Diary Saha's Happy Leaf Nursery** (use this exact spelling and casing)
- Address, phone, hours, Instagram and map coordinates live in `src/lib/business.ts`
- Colors (defined as Tailwind tokens in `src/app/globals.css`):

| Name | Hex | Token |
| --- | --- | --- |
| Fresh Leaf Green | `#2E7D32` | `leaf` |
| Earthy Bronze | `#B5895A` | `bronze` |
| Soil Charcoal | `#1E1B18` | `soil` |
| Off-White | `#FAF9F5` | `offwhite` |

## Business rules

- **Payment:** online payment only, via Razorpay. No cash on delivery.
- **Free delivery:** Trichy orders of ₹499 or more (`src/lib/shop.ts`).
- **Delivery:** hybrid, chosen by pincode.
  - Trichy local (`620xxx`): Zomato-style live GPS tracking of the rider.
  - Outstation (all other pincodes): courier AWB tracking.

## Orders

- Delivery types: `trichy_local` (₹49, free from ₹499) and `outstation_courier` (₹99 + ₹20 per extra item); see `src/lib/shop.ts`
- Server code lives in `src/lib/server/`; without Supabase keys it stores data in `.data/` (local testing only)
- Demo payments and the default admin PIN work only in development (or with `ALLOW_DEMO_MODE=true`)
- Orders are confirmed by both `/api/razorpay/verify-payment` and the signed `/api/razorpay/webhook`; confirming must stay idempotent
- Public tracking pages must never show full address, email or full phone
- Rider links carry an HMAC key; the order number alone must not authorise anything

## Data

- The storefront reads Supabase, or the spreadsheet when the Supabase keys are unset (`src/lib/plants.ts`)
- The plant assistant (`/api/chat`) is rule-based keyword matching (`src/lib/chat.ts`), not an LLM
- Cart prices are display-only; checkout re-prices on the server
- Schema: `supabase/schema.sql`
- Plant catalog: `Happy_Leaf_200_Plants_Catalog.xlsx`, sheet `Plants_200_Catalog`; import with `npm run import:plants`
- The Supabase service role key is server-only. Never expose it to the browser.

@AGENTS.md
