import { normalisePhone } from "@/lib/checkout";
import { rateLimited } from "@/lib/server/auth";
import { getOrder, listOrders } from "@/lib/server/orders";

export async function POST(request: Request) {
  if (rateLimited(request, "lookup", 20)) {
    return Response.json({ error: "Too many searches. Try again in a few minutes." }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as { query?: unknown } | null;
  const query = typeof body?.query === "string" ? body.query.trim() : "";
  const phone = normalisePhone(query);
  const orderNumber = /^HL-\d{6}-[A-Z0-9]{8}$/i.test(query) ? query.toUpperCase() : null;
  if (!phone && !orderNumber) {
    return Response.json({ error: "Enter an order number (HL-…) or a 10-digit phone number." }, { status: 400 });
  }

  try {
    const found = phone ? await listOrders(phone) : [await getOrder(orderNumber!)];
    const orders = found
      .flatMap((o) => (o && o.payment_status === "paid" ? [o] : []))
      .slice(0, 10)
      .map((o) => ({
        orderNumber: o.order_number,
        createdAt: o.created_at,
        status: o.order_status,
        total: Number(o.total_amount),
      }));
    return Response.json({ orders });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Order search is unavailable right now." }, { status: 500 });
  }
}
