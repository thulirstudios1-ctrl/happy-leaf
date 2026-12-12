"use client";

import { Bike, Check, CircleCheckBig, Copy, ExternalLink, MessageCircle, Package, PackageCheck, Phone, Truck } from "lucide-react";
import { useEffect, useState } from "react";
import { whatsappLink } from "@/lib/business";
import { NURSERY, rideMinutes, type Point } from "@/lib/geo";
import { geocode } from "@/lib/geocode";
import { STATUS_LABELS, type OrderStatus, type TrackingView as View } from "@/lib/order-types";
import { formatPrice } from "@/lib/shop";
import { createClient } from "@/lib/supabase/client";
import { TrackingMap } from "./tracking-map";

const REALTIME = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/** Refetches on Supabase Realtime pings, with polling as the fallback. */
function useLiveOrder(initial: View) {
  const [order, setOrder] = useState(initial);
  const number = initial.orderNumber;
  const finished = order.status === "delivered" || order.status === "cancelled";

  useEffect(() => {
    if (finished) return;
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch(`/api/track/${number}`, { cache: "no-store" });
        if (response.ok && active) setOrder((await response.json()) as View);
      } catch {
        // Offline for a moment; the next tick retries.
      }
    };
    const timer = setInterval(refresh, REALTIME ? 15_000 : 4_000);
    let unsubscribe = () => {};
    if (REALTIME) {
      const supabase = createClient();
      const channel = supabase.channel(`order:${number}`).on("broadcast", { event: "changed" }, refresh).subscribe();
      unsubscribe = () => void supabase.removeChannel(channel);
    }
    return () => {
      active = false;
      clearInterval(timer);
      unsubscribe();
    };
  }, [number, finished]);

  return order;
}

/** For orders with no pinned spot, the pincode is closer than the city-centre stand-in. */
function usePincodeLocation({ approximate, city, pincode }: View) {
  const [found, setFound] = useState<Point | null>(null);
  useEffect(() => {
    if (!approximate) return;
    let stale = false;
    void geocode({ city, pincode }, () => stale).then((match) => {
      if (!stale && match) setFound({ lat: match.lat, lng: match.lng });
    });
    return () => {
      stale = true;
    };
  }, [approximate, city, pincode]);
  return approximate ? found : null;
}

const LOCAL_STEPS = [
  { label: "Order Confirmed", icon: CircleCheckBig },
  { label: "Nursery Packing", icon: Package },
  { label: "Out for Delivery", icon: Bike },
  { label: "Delivered", icon: PackageCheck },
];
const COURIER_STEPS = [
  { label: "Order Confirmed", icon: CircleCheckBig },
  { label: "Safe Box Packed", icon: Package },
  { label: "Dispatched via Courier", icon: Truck },
  { label: "Delivered", icon: PackageCheck },
];
const STEP: Partial<Record<OrderStatus, number>> = {
  confirmed: 0,
  packed: 1,
  picked_up: 1,
  shipped: 2,
  out_for_delivery: 2,
  delivered: 3,
};

function Timeline({ order }: { order: View }) {
  const steps = order.deliveryType === "trichy_local" ? LOCAL_STEPS : COURIER_STEPS;
  const current = STEP[order.status] ?? -1;

  return (
    <ol className="flex rounded-2xl border border-soil/10 bg-white p-4">
      {steps.map(({ label, icon: Icon }, i) => {
        const reached = i <= current;
        const Mark = i < current ? Check : Icon;
        return (
          <li key={label} aria-current={i === current ? "step" : undefined} className="relative flex flex-1 flex-col items-center gap-2 text-center">
            {i > 0 && (
              <span className="absolute right-1/2 top-5 h-1 w-full -translate-y-1/2 bg-soil/10">
                <span className={`block h-full bg-leaf transition-all duration-700 ${reached ? "w-full" : "w-0"}`} />
              </span>
            )}
            <span className={`relative flex size-10 items-center justify-center rounded-full ${reached ? "bg-leaf text-white" : "bg-offwhite text-soil/40"}`}>
              {i === current && current < 3 && <span className="absolute inset-0 animate-ping rounded-full bg-leaf/40 motion-reduce:hidden" />}
              <Mark className="relative size-5" aria-hidden />
            </span>
            <span className={`text-[11px] font-medium leading-tight sm:text-sm ${reached ? "" : "text-soil/50"}`}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Eta({ order, byPincode }: { order: View; byPincode: boolean }) {
  if (order.status === "delivered") return <p className="text-2xl font-bold text-leaf">Delivered. Happy planting!</p>;
  if (!order.customer) return null;

  const position = order.rider?.position;
  const onTheWay = order.status === "out_for_delivery" && position;
  const minutes = rideMinutes(onTheWay ? position : NURSERY, order.customer);
  return (
    <div>
      <p className="text-xs font-semibold uppercase text-bronze">Estimated {onTheWay ? "arrival" : "ride time once dispatched"}</p>
      <p className="text-3xl font-extrabold">{order.approximate && "~"}{minutes} min</p>
      {order.approximate && (
        <p className="text-xs text-soil/60">Approximate: no location was pinned, so this is based on {byPincode ? "your pincode" : "central Trichy"}. Your rider delivers to your address.</p>
      )}
    </div>
  );
}

function RiderCard({ order }: { order: View }) {
  const { rider } = order;
  if (!rider) return <p className="rounded-2xl border border-soil/10 bg-white p-4 text-sm text-soil/70">A rider will be assigned soon.</p>;

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-soil/10 bg-white p-4">
      <span className="flex size-12 items-center justify-center rounded-full bg-leaf/10 text-leaf">
        <Bike className="size-6" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{rider.name}</p>
        <p className="text-xs text-soil/60">
          {rider.seenAt ? `Location updated ${new Date(rider.seenAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}` : "Your delivery rider"}
        </p>
      </div>
      {rider.phone && (
        <a href={`tel:+91${rider.phone}`} className="flex items-center gap-2 rounded-full bg-leaf px-4 py-2 text-sm font-semibold text-white">
          <Phone className="size-4" aria-hidden /> Call Rider
        </a>
      )}
    </div>
  );
}

function CourierCard({ courier }: { courier: View["courier"] }) {
  const [copied, setCopied] = useState(false);
  if (!courier) {
    return <p className="rounded-2xl border border-soil/10 bg-white p-4 text-sm text-soil/70">Courier details appear here once your box is dispatched.</p>;
  }
  return (
    <div className="space-y-3 rounded-2xl border border-soil/10 bg-white p-4">
      <p className="text-sm text-soil/60">Courier Partner</p>
      <p className="text-lg font-bold">{courier.partner}</p>
      <div className="flex items-center justify-between gap-3 rounded-lg bg-offwhite p-3">
        <span>
          <span className="block text-xs text-soil/60">AWB number</span>
          <span className="font-mono text-lg font-semibold">{courier.awb}</span>
        </span>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(courier.awb);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="flex cursor-pointer items-center gap-1 rounded-full border border-leaf px-3 py-1.5 text-sm font-semibold text-leaf"
        >
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      {courier.url && (
        <a href={courier.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-full bg-leaf py-2.5 font-semibold text-white">
          Track on courier website <ExternalLink className="size-4" aria-hidden />
        </a>
      )}
    </div>
  );
}

export function TrackingView({ initial }: { initial: View }) {
  const live = useLiveOrder(initial);
  const nearby = usePincodeLocation(live);
  const order = nearby && live.customer ? { ...live, customer: nearby } : live;
  const local = order.deliveryType === "trichy_local";

  // Arriving from checkout can keep the old scroll position; start at the timeline.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-soil/60">Order {order.orderNumber}{order.demo && " · Demo order"}</p>
        <h1 className="text-2xl font-bold">
          {!order.paid ? "Payment not completed" : order.status === "cancelled" ? "Order cancelled" : `Hi ${order.firstName}, ${local ? "Trichy delivery" : "courier delivery"}`}
        </h1>
        {order.paid && <p className="text-sm font-medium text-leaf" aria-live="polite">Status: {STATUS_LABELS[order.status]}</p>}
      </div>

      {order.paid && order.status !== "cancelled" && (
        <>
          <Timeline order={order} />
          {local ? (
            <>
              <Eta order={order} byPincode={Boolean(nearby)} />
              {order.status !== "delivered" && (
                <>
                  <RiderCard order={order} />
                  <TrackingMap customer={order.customer} approximate={order.approximate} rider={order.rider?.position ?? null} />
                </>
              )}
            </>
          ) : (
            <CourierCard courier={order.courier} />
          )}
        </>
      )}

      <a
        href={whatsappLink(`Hello, I need help with my order ${order.orderNumber}.`)}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 rounded-full border border-leaf bg-white py-2.5 text-sm font-semibold text-leaf"
      >
        <MessageCircle className="size-4" aria-hidden /> Need help? WhatsApp the nursery
      </a>

      <section className="rounded-2xl border border-soil/10 bg-white p-4 text-sm">
        <h2 className="mb-2 font-bold">Your order</h2>
        <ul className="space-y-1">
          {order.items.map((i) => (
            <li key={`${i.code}-${i.size}`} className="flex justify-between gap-3">
              <span>{i.name} ({i.size}) × {i.qty}</span>
              <span>{formatPrice(i.price * i.qty)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 flex justify-between border-t border-soil/10 pt-2">
          <span>Delivery</span><span>{order.shippingFee ? formatPrice(order.shippingFee) : "Free"}</span>
        </p>
        <p className="flex justify-between font-bold"><span>Total</span><span>{formatPrice(order.total)}</span></p>
        <p className="mt-2 text-xs text-soil/60">{order.city} {order.pincode} · Phone {order.maskedPhone}</p>
      </section>
    </div>
  );
}
