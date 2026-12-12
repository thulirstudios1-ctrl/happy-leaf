import type { Metadata } from "next";
import { OrderLookup } from "@/components/order-lookup";

export const metadata: Metadata = { title: "Track Order" };

export default function TrackPage() {
  return (
    <div className="mx-auto max-w-xl space-y-4 px-4 py-12 text-center">
      <h1 className="text-3xl font-bold">Track Order</h1>
      <p className="text-soil/70">Enter your order number, or the phone number you ordered with.</p>
      <OrderLookup />
    </div>
  );
}
