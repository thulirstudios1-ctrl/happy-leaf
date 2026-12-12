import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { TrackingView } from "@/components/tracking-view";
import { getOrder } from "@/lib/server/orders";
import { trackingView } from "@/lib/server/tracking";

export const metadata: Metadata = { title: "Track Order", robots: { index: false }, referrer: "no-referrer" };

async function Order({ params }: Pick<PageProps<"/track/[orderNumber]">, "params">) {
  await connection();
  const order = await getOrder((await params).orderNumber);
  if (!order) notFound();
  return <TrackingView initial={trackingView(order)} />;
}

export default function TrackOrderPage({ params }: PageProps<"/track/[orderNumber]">) {
  return (
    <div data-no-chat className="mx-auto max-w-2xl px-4 py-6">
      <Suspense fallback={<p className="py-24 text-center text-soil/60">Finding your order…</p>}>
        <Order params={params} />
      </Suspense>
    </div>
  );
}
