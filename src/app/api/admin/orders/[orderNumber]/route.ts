import { normalisePhone } from "@/lib/checkout";
import { STATUSES, type Order, type OrderStatus } from "@/lib/order-types";
import { isAdmin } from "@/lib/server/auth";
import { getOrder, updateOrder } from "@/lib/server/orders";

const fail = (error: string, status = 400) => Response.json({ error }, { status });
const str = (v: unknown, max = 80) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function PATCH(request: Request, { params }: RouteContext<"/api/admin/orders/[orderNumber]">) {
  if (!(await isAdmin())) return fail("Sign in again.", 401);
  const { orderNumber } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const order = await getOrder(orderNumber);
  if (!order || !body) return fail("Order not found.", 404);

  const patch: Partial<Order> = {};
  if ("status" in body) {
    if (!STATUSES[order.delivery_type].includes(body.status as OrderStatus)) return fail("Invalid status.");
    if (order.payment_status !== "paid" && body.status !== "cancelled") return fail("This order has not been paid.", 409);
    patch.order_status = body.status as OrderStatus;
  }

  if (order.delivery_type === "trichy_local" && "riderName" in body) {
    const name = str(body.riderName);
    const phone = normalisePhone(str(body.riderPhone));
    if (!name || !phone) return fail("Enter the rider's name and 10-digit phone number.");
    Object.assign(patch, { rider_name: name, rider_phone: phone });
  }

  if (order.delivery_type === "outstation_courier" && "courierPartner" in body) {
    const partner = str(body.courierPartner);
    const awb = str(body.awb, 40);
    const url = str(body.trackingUrl, 500);
    if (!partner || !awb) return fail("Enter the courier partner and AWB number.");
    if (url && !/^https:\/\/\S+$/i.test(url)) return fail("The tracking link must start with https://");
    Object.assign(patch, { courier_partner: partner, courier_awb: awb, courier_tracking_url: url || null });
  }

  if (!Object.keys(patch).length) return fail("Nothing to update.");
  await updateOrder(orderNumber, patch);
  return Response.json({ ok: true });
}
