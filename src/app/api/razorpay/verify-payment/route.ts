import { revalidateTag } from "next/cache";
import { demoAllowed, razorpayKeys } from "@/lib/server/env";
import { confirmPayment, getOrder } from "@/lib/server/orders";
import { validSignature } from "@/lib/server/razorpay";

const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const { orderNumber, razorpay_payment_id: paymentId, razorpay_signature: signature } = body ?? {};
  if (typeof orderNumber !== "string") return fail("Missing order number.");

  try {
    const order = await getOrder(orderNumber);
    if (!order?.razorpay_order_id) return fail("Order not found.", 404);
    const keys = razorpayKeys();
    let reference: string;

    if (order.razorpay_order_id.startsWith("demo_")) {
      // Demo orders can only be completed while no real gateway is configured.
      if (keys || !demoAllowed()) return fail("Demo payments are turned off.", 403);
      reference = `demo_pay_${orderNumber}`;
    } else {
      // The order id comes from our database, so a signature cannot be reused across orders.
      if (
        !keys ||
        typeof paymentId !== "string" ||
        typeof signature !== "string" ||
        !validSignature(keys, order.razorpay_order_id, paymentId, signature)
      ) {
        return fail("Payment could not be verified.");
      }
      reference = paymentId;
    }

    await confirmPayment(orderNumber, reference);
    revalidateTag("plants", { expire: 0 });
    return Response.json({ orderNumber });
  } catch (error) {
    console.error(error);
    return fail("We couldn't confirm the order yet.", 500);
  }
}
