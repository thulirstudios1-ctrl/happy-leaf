import { revalidateTag } from "next/cache";
import { confirmPayment, getOrderByGatewayId } from "@/lib/server/orders";
import { validWebhook } from "@/lib/server/razorpay";

type Payment = { id?: string; order_id?: string; amount?: number; currency?: string; status?: string };
type Event = { event?: string; payload?: { payment?: { entity?: Payment } } };

const reply = (message: string, status = 200) => Response.json({ message }, { status });

/**
 * Razorpay calls this server to server, so a paid order is confirmed even when
 * the customer closes the page. A non-2xx reply makes Razorpay retry.
 */
export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return reply("Webhook is not configured.", 503);

  const body = await request.text();
  if (!validWebhook(secret, body, request.headers.get("x-razorpay-signature") ?? "")) {
    return reply("Invalid signature.", 401);
  }

  let event: Event;
  try {
    event = JSON.parse(body) as Event;
  } catch {
    return reply("Invalid body.", 400);
  }
  if (event.event !== "order.paid" && event.event !== "payment.captured") return reply("Ignored.");

  const payment = event.payload?.payment?.entity;
  if (!payment?.id || !payment.order_id || payment.status !== "captured") return reply("Ignored.");

  try {
    const order = await getOrderByGatewayId(payment.order_id);
    // The Razorpay account may also take payments that are not from this shop.
    if (!order) return reply("Unknown order.");
    if (payment.currency !== "INR" || payment.amount !== Math.round(Number(order.total_amount) * 100)) {
      console.error(`Webhook amount mismatch for ${order.order_number}; not confirmed.`);
      return reply("Amount mismatch.");
    }
    await confirmPayment(order.order_number, payment.id);
    revalidateTag("plants", { expire: 0 });
    return reply("Confirmed.");
  } catch (error) {
    console.error(error);
    return reply("Temporary failure.", 500);
  }
}
