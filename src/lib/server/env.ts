import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Local conveniences (file storage, demo payments, default PIN) are off in a
 * production server unless explicitly allowed.
 */
export const demoAllowed = () =>
  process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_MODE === "true";

/** Service-role client, or null when Supabase is not fully configured. */
export function database() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function razorpayKeys() {
  const id = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  return id && secret ? { id, secret } : null;
}
