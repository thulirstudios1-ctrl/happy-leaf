"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { searchPlants } from "@/lib/search";
import { formatPrice } from "@/lib/shop";
import { PlantImage } from "./plant-image";

export type SearchEntry = { code: string; name: string; tamilName: string; image: string; price: number };

export function SearchBar({ entries }: { entries: SearchEntry[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const matches = searchPlants(entries, query);

  return (
    <form
      role="search"
      className="relative w-full"
      onSubmit={(e) => {
        e.preventDefault();
        if (!query.trim()) return;
        router.push(`/plants?q=${encodeURIComponent(query.trim())}`);
        setOpen(false);
      }}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-soil/40" aria-hidden />
      <input
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Search Malli, Sembaruthi, Snake Plant…"
        aria-label="Search plants in English or Tamil"
        className="w-full rounded-full border border-soil/15 bg-offwhite py-2 pl-9 pr-4 text-sm outline-none focus:border-leaf"
      />
      {open && query.trim() && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-96 overflow-y-auto rounded-xl border border-soil/10 bg-white shadow-xl">
          {matches.slice(0, 7).map((m) => (
            <Link
              key={m.code}
              href={`/plants/${m.code}`}
              onClick={() => {
                setOpen(false);
                setQuery("");
              }}
              className="flex items-center gap-3 px-3 py-2 hover:bg-offwhite"
            >
              <span className="relative size-10 shrink-0 overflow-hidden rounded-lg">
                <PlantImage src={m.image} alt="" sizes="40px" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{m.name}</span>
                <span lang="ta" className="block truncate text-xs text-bronze">{m.tamilName}</span>
              </span>
              <span className="text-xs text-soil/60">from {formatPrice(m.price)}</span>
            </Link>
          ))}
          {matches.length ? (
            <button type="submit" className="w-full cursor-pointer border-t border-soil/10 py-2 text-sm font-semibold text-leaf">
              See all {matches.length} results
            </button>
          ) : (
            <p className="px-3 py-3 text-sm text-soil/60">No plants match “{query.trim()}”.</p>
          )}
        </div>
      )}
    </form>
  );
}
