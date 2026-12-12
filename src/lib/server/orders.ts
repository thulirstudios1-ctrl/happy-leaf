import "server-only";
import { readCatalog } from "../catalog-file";
import type { Order } from "../order-types";
import { database, demoAllowed } from "./env";
import { readLocal, updateLocal } from "./local-db";

const none = (): Order[] => [];

function store() {
  const db = database();
  if (!db && !demoAllowed()) throw new Error("Supabase is not configured.");
  return db;
}

export async function createOrder(order: Order) {
  const db = store();
  if (!db) return updateLocal("orders", none, (all) => void all.push(order));
  const { error } = await db.from("orders").insert(order);
  if (error) throw new Error(`Could not save order: ${error.message}`);
}

export async function getOrder(orderNumber: string): Promise<Order | null> {
  const db = store();
  if (!db) return (await readLocal("orders", none)).find((o) => o.order_number === orderNumber) ?? null;
  const { data, error } = await db.from("orders").select("*").eq("order_number", orderNumber).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Order | null;
}

export async function listOrders(phone?: string): Promise<Order[]> {
  const db = store();
  if (!db) {
    const all = await readLocal("orders", none);
    return all.filter((o) => !phone || o.phone === phone).sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  let query = db.from("orders").select("*").order("created_at", { ascending: false }).limit(200);
  if (phone) query = query.eq("phone", phone);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data as Order[];
}

export async function getOrderByGatewayId(gatewayId: string): Promise<Order | null> {
  const db = store();
  if (!db) return (await readLocal("orders", none)).find((o) => o.razorpay_order_id === gatewayId) ?? null;
  const { data, error } = await db.from("orders").select("*").eq("razorpay_order_id", gatewayId).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Order | null;
}

/** Tells open tracking pages to refetch. Carries no order data. */
async function notify(orderNumber: string) {
  const db = database();
  if (!db) return;
  const channel = db.channel(`order:${orderNumber}`);
  try {
    await channel.httpSend("changed", {});
  } catch (error) {
    console.warn("Realtime notification failed", error);
  } finally {
    await db.removeChannel(channel);
  }
}

export async function updateOrder(orderNumber: string, patch: Partial<Order>): Promise<Order | null> {
  const db = store();
  let order: Order | null;
  if (!db) {
    order = await updateLocal("orders", none, (all) => {
      const found = all.find((o) => o.order_number === orderNumber);
      return found ? Object.assign(found, patch) : null;
    });
  } else {
    const { data, error } = await db.from("orders").update(patch).eq("order_number", orderNumber).select("*").maybeSingle();
    if (error) throw new Error(error.message);
    order = data as Order | null;
  }
  if (order) await notify(orderNumber);
  return order;
}

/** Marks an order paid and reduces stock. Safe to call more than once. */
export async function confirmPayment(orderNumber: string, paymentId: string) {
  const db = store();
  if (db) {
    const { error } = await db.rpc("confirm_order", { p_order_number: orderNumber, p_payment_id: paymentId });
    if (error) throw new Error(`Could not confirm order: ${error.message}`);
  } else {
    const items = await updateLocal("orders", none, (all) => {
      const order = all.find((o) => o.order_number === orderNumber);
      if (!order || (order.payment_status !== "pending" && order.payment_status !== "failed")) return null;
      Object.assign(order, { payment_status: "paid", razorpay_payment_id: paymentId });
      // Cancelled before the money arrived: keep it cancelled, to be refunded.
      if (order.order_status === "cancelled") return null;
      order.order_status = "confirmed";
      return order.items_json;
    });
    if (items) {
      await updateLocal("catalog", readCatalog, (rows) => {
        for (const item of items) {
          const row = rows.find((r) => r.plant_code === item.code);
          if (!row) continue;
          row.stock_qty = Math.max(0, row.stock_qty - item.qty);
          if (!row.stock_qty) row.in_stock = false;
        }
      });
    }
  }
  await notify(orderNumber);
}
