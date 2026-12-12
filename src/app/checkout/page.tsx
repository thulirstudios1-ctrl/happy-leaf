import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/checkout-form";
import { demoAllowed, razorpayKeys } from "@/lib/server/env";

export const metadata: Metadata = { title: "Checkout" };

async function Checkout() {
  // Keys are read per request, so adding them needs no rebuild.
  await connection();
  return <CheckoutForm demo={!razorpayKeys() && demoAllowed()} />;
}

export default function CheckoutPage() {
  return (
    <div data-no-chat className="mx-auto max-w-5xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-bold">Checkout</h1>
      <Suspense fallback={<p className="py-24 text-center text-soil/60">Loading checkout…</p>}>
        <Checkout />
      </Suspense>
    </div>
  );
}
