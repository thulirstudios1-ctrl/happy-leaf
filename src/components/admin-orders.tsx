"use client";

import { Copy, MessageCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { STATUSES, STATUS_LABELS, type Order } from "@/lib/order-types";
import { formatPrice, type DeliveryType } from "@/lib/shop";
import { adminPatch, button, field } from "./admin-api";

export type AdminOrder = Order & { riderKey: string };

function OrderCard({ order }: { order: AdminOrder }) {
  const router = useRouter();
  const [rider, setRider] = useState({ riderName: order.rider_name ?? "", riderPhone: order.rider_phone ?? "" });
  const [courier, setCourier] = useState({
    courierPartner: order.courier_partner ?? "",
    awb: order.courier_awb ?? "",
    trackingUrl: order.courier_tracking_url ?? "",
  });
  const [message, setMessage] = useState("");
  const local = order.delivery_type === "trichy_local";
  const paid = order.payment_status === "paid";

  async function save(body: unknown) {
    const error = await adminPatch(`/api/admin/orders/${order.order_number}`, body);
    setMessage(error || "Saved");
    if (!error) router.refresh();
  }

  const riderLink = () => `${window.location.origin}/rider/${order.order_number}?key=${order.riderKey}`;

  return (
    <li className="space-y-3 rounded-2xl border border-soil/10 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <a href={`/track/${order.order_number}`} target="_blank" className="font-bold hover:text-leaf">{order.order_number}</a>
          <p className="text-xs text-soil/60">{new Date(order.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="font-bold">{formatPrice(Number(order.total_amount))}</span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${paid ? "bg-leaf/10 text-leaf" : "bg-bronze/20"}`}>
            {order.razorpay_order_id?.startsWith("demo_") && paid ? "demo paid" : order.payment_status}
          </span>
        </div>
      </div>
      <p className="text-sm">
        <strong>{order.customer_name}</strong> · <a href={`tel:+91${order.phone}`} className="underline">{order.phone}</a> · {order.email}
        <br />
        {order.address}, {order.city} – {order.pincode}
      </p>
      <p className="text-sm text-soil/70">{order.items_json.map((i) => `${i.qty} × ${i.name} (${i.size})`).join(", ")}</p>

      <label className="flex items-center gap-2 text-sm font-medium">
        Status
        <select value={order.order_status} onChange={(e) => save({ status: e.target.value })} className={`${field} w-auto!`}>
          {order.order_status === "placed" && <option value="placed">{STATUS_LABELS.placed}</option>}
          {STATUSES[order.delivery_type].map((s) => (
            <option key={s} value={s} disabled={!paid && s !== "cancelled"}>{STATUS_LABELS[s]}</option>
          ))}
        </select>
      </label>

      {paid && local && (
        <form
          className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            save(rider);
          }}
        >
          <input required aria-label="Rider name" placeholder="Rider name" value={rider.riderName} onChange={(e) => setRider({ ...rider, riderName: e.target.value })} className={field} />
          <input required type="tel" aria-label="Rider phone" placeholder="Rider phone" value={rider.riderPhone} onChange={(e) => setRider({ ...rider, riderPhone: e.target.value })} className={field} />
          <button type="submit" className={button}>Assign rider</button>
        </form>
      )}
      {paid && local && (
        <div className="flex flex-wrap gap-2 text-sm">
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(riderLink());
              setMessage("Rider link copied");
            }}
            className="flex cursor-pointer items-center gap-1 rounded-full border border-leaf px-3 py-1.5 font-semibold text-leaf"
          >
            <Copy className="size-4" aria-hidden /> Copy rider link
          </button>
          {order.rider_phone && (
            <button
              type="button"
              onClick={() => {
                const text = `Happy Leaf delivery ${order.order_number}: ${riderLink()}`;
                window.open(`https://wa.me/91${order.rider_phone}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
              }}
              className="flex cursor-pointer items-center gap-1 rounded-full border border-leaf px-3 py-1.5 font-semibold text-leaf"
            >
              <MessageCircle className="size-4" aria-hidden /> Send on WhatsApp
            </button>
          )}
        </div>
      )}
      {paid && !local && (
        <form
          className="grid gap-2 sm:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            save(courier);
          }}
        >
          <input required aria-label="Courier partner" placeholder="Courier partner" value={courier.courierPartner} onChange={(e) => setCourier({ ...courier, courierPartner: e.target.value })} className={field} />
          <input required aria-label="AWB number" placeholder="AWB number" value={courier.awb} onChange={(e) => setCourier({ ...courier, awb: e.target.value })} className={field} />
          <input type="url" aria-label="Tracking URL" placeholder="https://… tracking link" value={courier.trackingUrl} onChange={(e) => setCourier({ ...courier, trackingUrl: e.target.value })} className={field} />
          <button type="submit" className={`${button} sm:col-span-3 sm:w-fit`}>Save courier details</button>
        </form>
      )}
      <p className="text-sm text-leaf" role="status">{message}</p>
    </li>
  );
}

export function AdminOrders({ orders }: { orders: AdminOrder[] }) {
  const router = useRouter();
  const [type, setType] = useState<DeliveryType>("trichy_local");
  const [unpaid, setUnpaid] = useState(false);
  const shown = orders.filter((o) => o.delivery_type === type && (unpaid || o.payment_status !== "pending"));

  // Pick up rider status changes; skipped while the tab is in the background.
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) router.refresh();
    }, 10_000);
    return () => clearInterval(timer);
  }, [router]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {([["trichy_local", "Trichy Local"], ["outstation_courier", "Outstation Courier"]] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={type === value}
            onClick={() => setType(value)}
            className={`cursor-pointer rounded-full border px-4 py-1.5 text-sm font-semibold ${type === value ? "border-leaf bg-leaf text-white" : "border-soil/20 bg-white"}`}
          >
            {label}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-1 text-sm">
          <input type="checkbox" checked={unpaid} onChange={(e) => setUnpaid(e.target.checked)} /> Show unpaid
        </label>
        <button type="button" onClick={() => router.refresh()} className="cursor-pointer text-sm font-semibold text-leaf">Refresh</button>
      </div>
      {shown.length === 0 && <p className="py-12 text-center text-soil/60">No orders here yet.</p>}
      <ul className="space-y-3">
        {shown.map((o) => (
          // Remount when the saved values change, so the inputs show them.
          <OrderCard key={`${o.order_number}|${o.rider_name}|${o.courier_awb}`} order={o} />
        ))}
      </ul>
    </div>
  );
}
