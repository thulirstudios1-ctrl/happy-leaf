"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { STATUS_LABELS, type OrderStatus } from "@/lib/order-types";
import { formatPrice } from "@/lib/shop";

type Result = { orderNumber: string; createdAt: string; status: OrderStatus; total: number };

export function OrderLookup() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function search(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setResults(null);
    setBusy(true);
    try {
      const response = await fetch("/api/track/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = (await response.json()) as { orders?: Result[]; error?: string };
      if (!response.ok) setError(data.error ?? "Search failed.");
      else setResults(data.orders ?? []);
    } catch {
      setError("Search failed. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      <form onSubmit={search} className="flex gap-2">
        <input
          required
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Order number or phone number"
          placeholder="Order number or phone number"
          className="min-w-0 flex-1 rounded-full border border-soil/20 bg-white px-4 py-3 outline-none focus:border-leaf"
        />
        <button type="submit" disabled={busy} className="flex cursor-pointer items-center gap-2 rounded-full bg-leaf px-5 font-semibold text-white disabled:opacity-50">
          <Search className="size-4" aria-hidden /> {busy ? "…" : "Track"}
        </button>
      </form>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {results?.length === 0 && <p className="text-sm text-soil/60">No paid orders found for that search.</p>}
      <ul className="space-y-2">
        {results?.map((o) => (
          <li key={o.orderNumber}>
            <Link href={`/track/${o.orderNumber}`} className="flex items-center justify-between gap-3 rounded-xl border border-soil/10 bg-white p-4 text-left hover:border-leaf">
              <span>
                <span className="block font-semibold">{o.orderNumber}</span>
                <span className="text-xs text-soil/60">{new Date(o.createdAt).toLocaleDateString("en-IN")} · {formatPrice(o.total)}</span>
              </span>
              <span className="rounded-full bg-leaf/10 px-3 py-1 text-xs font-semibold text-leaf">{STATUS_LABELS[o.status]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
