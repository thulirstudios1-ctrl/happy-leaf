import "server-only";
import { createHmac } from "node:crypto";
import { safeEqual } from "./auth";

type Keys = { id: string; secret: string };

export async function createRazorpayOrder(keys: Keys, amountRupees: number, receipt: string): Promise<string> {
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${keys.id}:${keys.secret}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ amount: Math.round(amountRupees * 100), currency: "INR", receipt }),
  });
  if (!response.ok) throw new Error(`Razorpay order failed with HTTP ${response.status}`);
  return ((await response.json()) as { id: string }).id;
}

/** Webhooks are signed over the exact bytes received, with their own secret. */
export function validWebhook(secret: string, body: string, signature: string) {
  return safeEqual(createHmac("sha256", secret).update(body).digest("hex"), signature);
}

export function validSignature(keys: Keys, orderId: string, paymentId: string, signature: string) {
  const expected = createHmac("sha256", keys.secret).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqual(expected, signature);
}
