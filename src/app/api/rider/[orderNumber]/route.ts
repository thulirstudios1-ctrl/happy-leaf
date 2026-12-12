import type { OrderStatus } from "@/lib/order-types";
import { riderKey, safeEqual } from "@/lib/server/auth";
import { getOrder, updateOrder } from "@/lib/server/orders";

// The statuses a rider may move on from, for each button.
const ALLOWED_FROM: Partial<Record<OrderStatus, OrderStatus[]>> = {
  picked_up: ["confirmed", "packed"],
  out_for_delivery: ["confirmed", "packed", "picked_up"],
  delivered: ["picked_up", "out_for_delivery"],
};

const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(request: Request, { params }: RouteContext<"/api/rider/[orderNumber]">) {
  const { orderNumber } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (typeof body?.key !== "string" || !safeEqual(body.key, riderKey(orderNumber))) {
    return fail("This rider link is not valid.", 403);
  }

  const order = await getOrder(orderNumber);
  if (!order || order.delivery_type !== "trichy_local" || order.payment_status !== "paid") {
    return fail("Order not available for delivery.", 404);
  }
  if (order.order_status === "delivered" || order.order_status === "cancelled") {
    return fail(`This order is already ${order.order_status}.`, 409);
  }

  const { status, lat, lng } = body;
  if (typeof status === "string") {
    if (!ALLOWED_FROM[status as OrderStatus]?.includes(order.order_status)) {
      return fail("That step is not available for this order now.", 409);
    }
    await updateOrder(orderNumber, { order_status: status as OrderStatus });
    return Response.json({ status });
  }

  if (typeof lat !== "number" || typeof lng !== "number" || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return fail("Invalid location.");
  }
  await updateOrder(orderNumber, { rider_lat: lat, rider_lng: lng, rider_updated_at: new Date().toISOString() });
  return Response.json({ status: order.order_status });
}
