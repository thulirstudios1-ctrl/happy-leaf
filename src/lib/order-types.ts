import type { DeliveryType } from "./shop";
import type { Size } from "./types";

export type OrderStatus =
  | "placed"
  | "confirmed"
  | "packed"
  | "picked_up"
  | "out_for_delivery"
  | "shipped"
  | "delivered"
  | "cancelled";

export const STATUS_LABELS: Record<OrderStatus, string> = {
  placed: "Awaiting payment",
  confirmed: "Order Confirmed",
  packed: "Packed",
  picked_up: "Picked Up",
  out_for_delivery: "Out for Delivery",
  shipped: "Dispatched via Courier",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** Statuses an admin may set, per delivery type. */
export const STATUSES: Record<DeliveryType, OrderStatus[]> = {
  trichy_local: ["confirmed", "packed", "picked_up", "out_for_delivery", "delivered", "cancelled"],
  outstation_courier: ["confirmed", "packed", "shipped", "delivered", "cancelled"],
};

export type OrderItem = {
  code: string;
  name: string;
  tamilName: string;
  size: Size;
  qty: number;
  price: number;
};

/** A row of the `orders` table. */
export type Order = {
  order_number: string;
  created_at: string;
  customer_name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  pincode: string;
  delivery_type: DeliveryType;
  customer_lat: number | null;
  customer_lng: number | null;
  items_json: OrderItem[];
  subtotal: number;
  shipping_fee: number;
  total_amount: number;
  payment_status: "pending" | "paid" | "failed" | "refunded";
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  order_status: OrderStatus;
  rider_name: string | null;
  rider_phone: string | null;
  rider_lat: number | null;
  rider_lng: number | null;
  rider_updated_at: string | null;
  courier_partner: string | null;
  courier_awb: string | null;
  courier_tracking_url: string | null;
};

/** What the public tracking page may show: no full address, email or full phone. */
export type TrackingView = {
  orderNumber: string;
  createdAt: string;
  firstName: string;
  maskedPhone: string;
  city: string;
  pincode: string;
  deliveryType: DeliveryType;
  status: OrderStatus;
  paid: boolean;
  demo: boolean;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  customer: { lat: number; lng: number } | null;
  /** True when `customer` is the Trichy default rather than a pinned location. */
  approximate: boolean;
  rider: { name: string; phone: string | null; position: { lat: number; lng: number } | null; seenAt: string | null } | null;
  courier: { partner: string; awb: string; url: string | null } | null;
};
