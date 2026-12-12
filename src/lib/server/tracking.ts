import "server-only";
import { TRICHY_DEFAULT_PIN } from "../geo";
import type { Order, TrackingView } from "../order-types";

const point = (lat: number | null, lng: number | null) => (lat === null || lng === null ? null : { lat, lng });

export function trackingView(order: Order): TrackingView {
  const local = order.delivery_type === "trichy_local";
  const riding = order.order_status === "picked_up" || order.order_status === "out_for_delivery";
  const finished = order.order_status === "delivered" || order.order_status === "cancelled";

  const pinned = point(order.customer_lat, order.customer_lng);

  return {
    orderNumber: order.order_number,
    createdAt: order.created_at,
    firstName: order.customer_name.split(/\s+/)[0],
    maskedPhone: `••••••${order.phone.slice(-4)}`,
    city: order.city,
    pincode: order.pincode,
    deliveryType: order.delivery_type,
    status: order.order_status,
    paid: order.payment_status === "paid",
    demo: order.razorpay_order_id?.startsWith("demo_") ?? false,
    items: order.items_json,
    subtotal: Number(order.subtotal),
    shippingFee: Number(order.shipping_fee),
    total: Number(order.total_amount),
    // Locations are only exposed while they are useful.
    customer: local && !finished ? (pinned ?? TRICHY_DEFAULT_PIN) : null,
    approximate: local && !finished && !pinned,
    rider:
      local && order.rider_name && !finished
        ? {
            name: order.rider_name,
            phone: order.rider_phone,
            position: riding ? point(order.rider_lat, order.rider_lng) : null,
            seenAt: riding ? order.rider_updated_at : null,
          }
        : null,
    courier:
      !local && order.courier_awb
        ? { partner: order.courier_partner ?? "Courier", awb: order.courier_awb, url: order.courier_tracking_url }
        : null,
  };
}
