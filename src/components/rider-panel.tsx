"use client";

import { Bike, Navigation, PackageCheck, Phone, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { STATUS_LABELS, type OrderStatus } from "@/lib/order-types";

type Props = {
  orderNumber: string;
  riderKey: string;
  initialStatus: OrderStatus;
  customer: { name: string; phone: string; address: string; pincode: string; lat: number | null; lng: number | null };
  items: string[];
};

const ACTIONS: { status: OrderStatus; label: string; icon: typeof Bike; from: OrderStatus[] }[] = [
  { status: "picked_up", label: "Picked Up", icon: ShoppingBag, from: ["confirmed", "packed"] },
  { status: "out_for_delivery", label: "Out for Delivery", icon: Bike, from: ["confirmed", "packed", "picked_up"] },
  { status: "delivered", label: "Delivered", icon: PackageCheck, from: ["picked_up", "out_for_delivery"] },
];

const SEND_EVERY_MS = 5000;

export function RiderPanel({ orderNumber, riderKey, initialStatus, customer, items }: Props) {
  const [status, setStatus] = useState(initialStatus);
  const [sharing, setSharing] = useState(false);
  const [gps, setGps] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const finished = status === "delivered" || status === "cancelled";
  const tracking = sharing && !finished;

  async function post(body: Record<string, unknown>) {
    const response = await fetch(`/api/rider/${orderNumber}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: riderKey, ...body }),
    });
    const data = (await response.json()) as { status?: OrderStatus; error?: string };
    if (!response.ok) throw new Error(data.error);
    if (data.status) setStatus(data.status);
  }

  async function move(next: OrderStatus) {
    if (next === "delivered" && !window.confirm("Mark this order as delivered?")) return;
    setBusy(true);
    setError("");
    try {
      await post({ status: next });
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Could not update. Try again.");
    }
    setBusy(false);
  }

  useEffect(() => {
    if (!tracking) return;
    let last = 0;
    // Keeps the screen on, since phones pause GPS for locked screens.
    const lock = navigator.wakeLock?.request("screen").catch(() => null);
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (Date.now() - last < SEND_EVERY_MS) return;
        last = Date.now();
        fetch(`/api/rider/${orderNumber}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: riderKey, lat: coords.latitude, lng: coords.longitude }),
        })
          .then((r) => setGps(r.ok ? `Location sent ${new Date().toLocaleTimeString("en-IN")}` : "Location was not accepted."))
          .catch(() => setGps("No network. Will retry."));
      },
      (e) => {
        setGps(e.code === e.PERMISSION_DENIED ? "Allow location access for this site, then switch sharing on again." : "Waiting for GPS signal…");
        if (e.code === e.PERMISSION_DENIED) setSharing(false);
      },
      { enableHighAccuracy: true, maximumAge: 2000 },
    );
    return () => {
      navigator.geolocation.clearWatch(watch);
      lock?.then((l) => l?.release());
    };
  }, [tracking, orderNumber, riderKey]);

  const destination = customer.lat === null ? `${customer.address} ${customer.pincode}` : `${customer.lat},${customer.lng}`;

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-soil/60">{orderNumber}</p>
        <h1 className="text-2xl font-bold" aria-live="polite">{STATUS_LABELS[status]}</h1>
      </div>

      <section className="space-y-2 rounded-2xl border border-soil/10 bg-white p-4">
        <p className="text-lg font-semibold">{customer.name}</p>
        <p className="text-sm">{customer.address} – {customer.pincode}</p>
        <ul className="text-sm text-soil/60">{items.map((i) => <li key={i}>{i}</li>)}</ul>
        <div className="grid grid-cols-2 gap-2 pt-2">
          <a href={`tel:+91${customer.phone}`} className="flex items-center justify-center gap-2 rounded-xl border border-leaf py-3 font-semibold text-leaf">
            <Phone className="size-5" aria-hidden /> Call
          </a>
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl border border-leaf py-3 font-semibold text-leaf"
          >
            <Navigation className="size-5" aria-hidden /> Directions
          </a>
        </div>
      </section>

      <label className={`flex items-center justify-between rounded-2xl p-4 text-lg font-bold ${tracking ? "bg-leaf text-white" : "border border-soil/10 bg-white"}`}>
        Share Live GPS
        <input
          type="checkbox"
          role="switch"
          checked={tracking}
          disabled={finished}
          onChange={(e) => {
            if (e.target.checked && !navigator.geolocation) return setGps("This browser has no GPS support.");
            setSharing(e.target.checked);
            setGps(e.target.checked ? "Waiting for GPS signal…" : "");
          }}
          className="size-7 accent-bronze"
        />
      </label>
      <p className="text-sm text-soil/60" aria-live="polite">{gps || "Keep this page open while you ride."}</p>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="space-y-3">
        {ACTIONS.map(({ status: next, label, icon: Icon, from }) => (
          <button
            key={next}
            type="button"
            disabled={busy || !from.includes(status)}
            onClick={() => move(next)}
            className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl bg-leaf py-5 text-xl font-bold text-white disabled:cursor-not-allowed disabled:bg-soil/15 disabled:text-soil/40"
          >
            <Icon className="size-7" aria-hidden /> {label}
          </button>
        ))}
      </div>
    </div>
  );
}
