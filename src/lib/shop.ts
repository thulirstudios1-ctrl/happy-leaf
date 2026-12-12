export const FREE_DELIVERY_THRESHOLD = 499;
export const LOCAL_FEE = 49;
export const COURIER_BASE_FEE = 99;
export const COURIER_EXTRA_ITEM_FEE = 20;

export const formatPrice = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

export type DeliveryType = "trichy_local" | "outstation_courier";

export const isPincode = (value: string) => /^[1-9]\d{5}$/.test(value);

export const deliveryType = (pincode: string): DeliveryType =>
  pincode.startsWith("620") ? "trichy_local" : "outstation_courier";

export function shippingFee(type: DeliveryType, subtotal: number, units: number) {
  if (type === "trichy_local") return subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : LOCAL_FEE;
  return COURIER_BASE_FEE + COURIER_EXTRA_ITEM_FEE * Math.max(0, units - 1);
}
