import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { RiderPanel } from "@/components/rider-panel";
import { riderKey, safeEqual } from "@/lib/server/auth";
import { getOrder } from "@/lib/server/orders";

export const metadata: Metadata = { title: "Rider", robots: { index: false }, referrer: "no-referrer" };

async function Rider({ params, searchParams }: PageProps<"/rider/[orderNumber]">) {
  await connection();
  const { orderNumber } = await params;
  const { key } = await searchParams;

  // Customers know the order number, so it alone must not open this page.
  if (typeof key !== "string" || !safeEqual(key, riderKey(orderNumber))) {
    return <p className="py-24 text-center">This rider link is not valid. Ask the nursery to send it again.</p>;
  }
  const order = await getOrder(orderNumber);
  if (!order || order.delivery_type !== "trichy_local" || order.payment_status !== "paid") {
    return <p className="py-24 text-center">This order is not available for local delivery.</p>;
  }

  return (
    <RiderPanel
      orderNumber={orderNumber}
      riderKey={key}
      initialStatus={order.order_status}
      customer={{
        name: order.customer_name,
        phone: order.phone,
        address: order.address,
        pincode: order.pincode,
        lat: order.customer_lat,
        lng: order.customer_lng,
      }}
      items={order.items_json.map((i) => `${i.qty} × ${i.name} (${i.size})`)}
    />
  );
}

export default function RiderPage(props: PageProps<"/rider/[orderNumber]">) {
  return (
    <div data-bare className="mx-auto max-w-md px-4 py-6">
      <Suspense fallback={<p className="py-24 text-center text-soil/60">Loading delivery…</p>}>
        <Rider {...props} />
      </Suspense>
    </div>
  );
}
