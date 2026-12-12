import { deliveryType, isPincode } from "./shop";
import { SIZES, type Size } from "./types";

export type CustomerDetails = {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  pincode: string;
  location: { lat: number; lng: number } | null;
};

export type CartLine = { code: string; size: Size; qty: number };

/** Accepts "+91 98765 43210" and similar; returns the 10 digits or null. */
export function normalisePhone(value: string) {
  const digits = value.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function parseCustomer(input: unknown): { customer: CustomerDetails } | { error: string } {
  const data = (input ?? {}) as Record<string, unknown>;
  const [name, email, address, city, pincode] = ["name", "email", "address", "city", "pincode"].map((k) => str(data[k]));
  const phone = normalisePhone(str(data.phone));

  if (name.length < 2 || name.length > 80) return { error: "Enter your full name." };
  if (!phone) return { error: "Enter a 10-digit Indian mobile number." };
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (address.length < 10 || address.length > 300) return { error: "Enter your full address (10 to 300 characters)." };
  if (city.length < 2 || city.length > 60) return { error: "Enter your city." };
  if (!isPincode(pincode)) return { error: "Enter a 6-digit pincode." };

  const point = data.location as { lat?: unknown; lng?: unknown } | null | undefined;
  const location =
    deliveryType(pincode) === "trichy_local" &&
    typeof point?.lat === "number" &&
    typeof point.lng === "number" &&
    Math.abs(point.lat) <= 90 &&
    Math.abs(point.lng) <= 180
      ? { lat: point.lat, lng: point.lng }
      : null;

  return { customer: { name, phone, email, address, city, pincode, location } };
}

export function parseLines(input: unknown): CartLine[] | null {
  if (!Array.isArray(input) || !input.length || input.length > 50) return null;
  const valid = input.every(
    (l) => typeof l?.code === "string" && SIZES.includes(l.size) && Number.isInteger(l.qty) && l.qty > 0 && l.qty <= 99,
  );
  return valid ? (input as CartLine[]).map(({ code, size, qty }) => ({ code, size, qty })) : null;
}
