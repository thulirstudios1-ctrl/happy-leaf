import { randomInt } from "node:crypto";
import { parseCustomer, parseLines } from "@/lib/checkout";
import type { Order, OrderItem } from "@/lib/order-types";
import { loadRows } from "@/lib/server/catalog";
import { demoAllowed, razorpayKeys } from "@/lib/server/env";
import { createOrder } from "@/lib/server/orders";
import { createRazorpayOrder } from "@/lib/server/razorpay";
import { deliveryType, shippingFee } from "@/lib/shop";

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/** Random enough that one customer cannot guess another's tracking page. */
function newOrderNumber() {
  // Dated in Indian Standard Time.
  const day = new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(2, 10).replaceAll("-", "");
  return `HL-${day}-${Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;
}

const fail = (error: string, status = 400, extra = {}) => Response.json({ error, ...extra }, { status });

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const parsed = parseCustomer(body?.customer);
  if ("error" in parsed) return fail(parsed.error);
  const lines = parseLines(body?.items);
  if (!lines) return fail("Your cart is empty or invalid.");

  const keys = razorpayKeys();
  if (!keys && !demoAllowed()) return fail("Online payment is not set up yet.", 503);

  try {
    // Prices and stock always come from the catalog, never from the browser.
    const rows = new Map((await loadRows()).map((r) => [r.plant_code, r]));
    const wanted = new Map<string, number>();
    const items: OrderItem[] = [];

    for (const line of lines) {
      const row = rows.get(line.code);
      if (!row) return fail("A plant in your cart is no longer sold. Remove it and try again.", 409);
      const total = (wanted.get(line.code) ?? 0) + line.qty;
      wanted.set(line.code, total);
      if (!row.in_stock || total > row.stock_qty) {
        return fail(`Only ${row.in_stock ? row.stock_qty : 0} of ${row.name} left. Update your cart.`, 409);
      }
      const price = Number({ Small: row.price_small, Medium: row.price_medium, Large: row.price_large }[line.size]);
      items.push({ ...line, name: row.name, tamilName: row.tamil_name, price });
    }

    const { customer } = parsed;
    const type = deliveryType(customer.pincode);
    const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
    const units = items.reduce((n, i) => n + i.qty, 0);
    const fee = shippingFee(type, subtotal, units);
    const total = subtotal + fee;

    if (body?.expectedTotal !== total) {
      return fail("Prices have changed. Check the new total and pay again.", 409, {
        prices: items.map(({ code, size, price }) => ({ code, size, price })),
      });
    }

    const orderNumber = newOrderNumber();
    const gatewayId = keys
      ? await createRazorpayOrder(keys, total, orderNumber)
      : `demo_order_${orderNumber}`;

    const order: Order = {
      order_number: orderNumber,
      created_at: new Date().toISOString(),
      customer_name: customer.name,
      phone: customer.phone,
      email: customer.email,
      address: customer.address,
      city: customer.city,
      pincode: customer.pincode,
      delivery_type: type,
      customer_lat: customer.location?.lat ?? null,
      customer_lng: customer.location?.lng ?? null,
      items_json: items,
      subtotal,
      shipping_fee: fee,
      total_amount: total,
      payment_status: "pending",
      razorpay_order_id: gatewayId,
      razorpay_payment_id: null,
      order_status: "placed",
      rider_name: null,
      rider_phone: null,
      rider_lat: null,
      rider_lng: null,
      rider_updated_at: null,
      courier_partner: null,
      courier_awb: null,
      courier_tracking_url: null,
    };
    await createOrder(order);

    return Response.json({
      orderNumber,
      demo: !keys,
      keyId: keys?.id ?? null,
      razorpayOrderId: gatewayId,
      amount: Math.round(total * 100),
    });
  } catch (error) {
    console.error(error);
    return fail("We couldn't start the payment. You have not been charged.", 502);
  }
}
