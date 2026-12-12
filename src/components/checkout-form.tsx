"use client";

import { Lock, MapPin, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BUSINESS } from "@/lib/business";
import { clearCart, refreshPrices, useCart } from "@/lib/cart-store";
import { geocode, type Match } from "@/lib/geocode";
import { FREE_DELIVERY_THRESHOLD, deliveryType, formatPrice, isPincode, shippingFee } from "@/lib/shop";
import { LocationPicker } from "./location-picker";

type Created = {
  orderNumber: string;
  demo: boolean;
  keyId: string;
  razorpayOrderId: string;
  amount: number;
  error?: string;
  prices?: Parameters<typeof refreshPrices>[0];
};

type RazorpayOptions = Record<string, unknown>;
declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

function loadRazorpay() {
  return new Promise<void>((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error("Could not load the payment window."));
    };
    document.body.appendChild(script);
  });
}

const FIELDS = [
  { name: "name", label: "Full Name", autoComplete: "name", type: "text" },
  { name: "phone", label: "Phone (10 digits)", autoComplete: "tel", type: "tel" },
  { name: "email", label: "Email", autoComplete: "email", type: "email" },
  { name: "address", label: "Full Address", autoComplete: "street-address", type: "textarea" },
  { name: "city", label: "City", autoComplete: "address-level2", type: "text" },
  { name: "pincode", label: "Pincode (6 digits)", autoComplete: "postal-code", type: "text" },
] as const;

const input = "w-full rounded-lg border border-soil/20 bg-white px-3 py-2 text-sm outline-none focus:border-leaf";

export function CheckoutForm({ demo }: { demo: boolean }) {
  const router = useRouter();
  const { items } = useCart();
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "", city: "", pincode: "" });
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationNote, setLocationNote] = useState("");
  const [suggestion, setSuggestion] = useState<Match | null>(null);
  // Bumped by every pin attempt, so a slow GPS fix can't overwrite a newer manual pin.
  const pinAttempt = useRef(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
  const units = items.reduce((n, i) => n + i.qty, 0);
  const type = isPincode(form.pincode) ? deliveryType(form.pincode) : null;
  const fee = type ? shippingFee(type, subtotal, units) : null;
  const total = subtotal + (fee ?? 0);

  // Move the map to the typed address once typing pauses. A confirmed pin is left alone.
  const { address, city, pincode } = form;
  const confirmed = Boolean(location);
  useEffect(() => {
    if (confirmed || !isPincode(pincode)) return;
    let stale = false;
    const timer = setTimeout(async () => {
      const match = await geocode({ address, city, pincode }, () => stale);
      if (stale) return;
      setSuggestion(match);
      setLocationNote(
        !match
          ? "We couldn't find that address. Tap the map or drag the pin to your doorstep."
          : match.precision === "street"
            ? "Found your street. Check the pin, and drag it to your doorstep."
            : `Showing your ${match.precision === "area" ? "area" : "city"} only. Drag the pin to your doorstep.`,
      );
    }, 1500);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [address, city, pincode, confirmed]);

  if (done) return <p className="py-24 text-center">Payment received. Opening your order…</p>;
  if (!items.length) {
    return (
      <div className="py-24 text-center">
        <p className="mb-4 text-soil/60">Your cart is empty.</p>
        <Link href="/plants" className="rounded-full bg-leaf px-6 py-2 font-semibold text-white">Shop Plants</Link>
      </div>
    );
  }

  function pinLocation() {
    const fallback = "Tap the map or drag the pin to your doorstep.";
    if (!navigator.geolocation) return setLocationNote(fallback);
    const attempt = ++pinAttempt.current;
    setLocationNote("Finding you…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (attempt !== pinAttempt.current) return;
        setLocation({ lat: coords.latitude, lng: coords.longitude });
        setLocationNote("Location pinned. Drag the pin if it's not quite right.");
      },
      () => {
        if (attempt === pinAttempt.current) setLocationNote(`GPS not shared. ${fallback}`);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  function pickOnMap(point: { lat: number; lng: number }) {
    pinAttempt.current++;
    setLocation(point);
    setLocationNote(type === "trichy_local" ? "Location pinned. Your rider will head here." : "Location pinned.");
  }

  async function verify(body: Record<string, unknown> & { orderNumber: string }) {
    try {
      const response = await fetch("/api/razorpay/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error();
      setDone(true);
      clearCart();
      router.push(`/track/${body.orderNumber}`);
    } catch {
      setError(
        demo
          ? "The demo order could not be completed. Please try again."
          : `We couldn't confirm your payment. Please don't pay again; contact us on ${BUSINESS.phone} with order number ${body.orderNumber}.`,
      );
      setBusy(false);
    }
  }

  async function pay(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (!demo) await loadRazorpay();
      const response = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: { ...form, location: type === "trichy_local" ? location : null },
          items: items.map(({ code, size, qty }) => ({ code, size, qty })),
          expectedTotal: total,
        }),
      });
      const created = (await response.json()) as Created;
      if (!response.ok) {
        if (created.prices) refreshPrices(created.prices);
        throw new Error(created.error);
      }
      if (created.demo) return await verify({ orderNumber: created.orderNumber });

      new window.Razorpay!({
        key: created.keyId,
        order_id: created.razorpayOrderId,
        amount: created.amount,
        currency: "INR",
        name: BUSINESS.name,
        description: `Order ${created.orderNumber}`,
        image: `${window.location.origin}/logo.jpg`,
        prefill: { name: form.name, email: form.email, contact: form.phone },
        theme: { color: "#2E7D32" },
        handler: (result: Record<string, string>) => verify({ ...result, orderNumber: created.orderNumber }),
        modal: { ondismiss: () => setBusy(false) },
      }).open();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={pay} className="grid gap-6 md:grid-cols-[1fr_22rem]">
      <fieldset disabled={busy} className="space-y-3 rounded-2xl border border-soil/10 bg-white p-4">
        <legend className="sr-only">Delivery details</legend>
        <h2 className="text-lg font-bold">Delivery details</h2>
        {FIELDS.map((field) => {
          const props = {
            required: true,
            name: field.name,
            autoComplete: field.autoComplete,
            value: form[field.name],
            className: input,
            onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
              const value = field.name === "pincode" ? e.target.value.replace(/\D/g, "").slice(0, 6) : e.target.value;
              // A new pincode is a new place, so the old pin no longer applies.
              if (field.name === "pincode" && value !== form.pincode) {
                pinAttempt.current++;
                setLocation(null);
                setSuggestion(null);
                setLocationNote("");
              }
              setForm((f) => ({ ...f, [field.name]: value }));
            },
          };
          return (
            <label key={field.name} className="block text-sm font-medium">
              {field.label}
              {field.type === "textarea" ? (
                <textarea {...props} rows={3} minLength={10} maxLength={300} />
              ) : (
                <input
                  {...props}
                  type={field.type}
                  inputMode={field.name === "pincode" ? "numeric" : undefined}
                  pattern={field.name === "pincode" ? "[1-9][0-9]{5}" : undefined}
                />
              )}
            </label>
          );
        })}
        {type && (
          <p className="rounded-lg bg-offwhite p-3 text-sm" aria-live="polite">
            {type === "trichy_local"
              ? "Trichy local delivery with live rider tracking."
              : "Outstation courier in a safe corrugated box, with AWB tracking."}
          </p>
        )}
        {type && (
          <div className="space-y-2 rounded-xl border-2 border-leaf bg-leaf/5 p-3">
            <button type="button" onClick={pinLocation} className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-leaf px-4 py-3 text-sm font-semibold text-white">
              <MapPin className="size-5" aria-hidden /> Use my current location
            </button>
            <p className="text-xs text-soil/70" aria-live="polite">
              {locationNote || "The map follows your address and pincode. Drag the pin to set the exact spot."}
            </p>
            <LocationPicker value={location} suggestion={suggestion} onPick={pickOnMap} />
            {type === "trichy_local" && !location && suggestion && (
              <button type="button" onClick={() => pickOnMap(suggestion)} className="w-full cursor-pointer rounded-full border border-leaf py-2 text-sm font-semibold text-leaf">
                Yes, deliver to this pin
              </button>
            )}
            {type === "outstation_courier" && <p className="text-xs text-soil/60">The courier delivers to the address you typed.</p>}
          </div>
        )}
      </fieldset>

      <section className="h-fit space-y-3 rounded-2xl border border-soil/10 bg-white p-4">
        <h2 className="text-lg font-bold">Order summary</h2>
        <ul className="space-y-2 text-sm">
          {items.map((i) => (
            <li key={`${i.code}-${i.size}`} className="flex justify-between gap-3">
              <span>{i.name} <span className="text-soil/60">({i.size}) × {i.qty}</span></span>
              <span className="font-medium">{formatPrice(i.price * i.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-1 border-t border-soil/10 pt-3 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
          <div className="flex justify-between">
            <dt>Delivery</dt>
            <dd>{fee === null ? "Enter pincode" : fee === 0 ? "Free" : formatPrice(fee)}</dd>
          </div>
          <div className="flex justify-between pt-1 text-base font-bold"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
        </dl>
        {type === "trichy_local" && subtotal < FREE_DELIVERY_THRESHOLD && (
          <p className="text-xs text-leaf">Add {formatPrice(FREE_DELIVERY_THRESHOLD - subtotal)} more for free delivery.</p>
        )}
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {demo && (
          <p className="rounded-lg bg-bronze/15 p-3 text-xs">
            <strong>Demo mode:</strong> Razorpay keys are not set, so no money is taken.
          </p>
        )}
        <button type="submit" disabled={busy || fee === null} className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-leaf py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
          <Lock className="size-4" aria-hidden />
          {busy ? "Please wait…" : demo ? `Demo Payment ${formatPrice(total)}` : `Pay ${formatPrice(total)} with Razorpay`}
        </button>
        <p className="flex items-center justify-center gap-1 text-xs text-soil/60">
          <ShieldCheck className="size-3.5" aria-hidden /> Online payment only
        </p>
      </section>
    </form>
  );
}
