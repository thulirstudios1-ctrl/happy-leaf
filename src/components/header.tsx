"use client";

import { PackageSearch, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { setCartOpen, useCart } from "@/lib/cart-store";
import { CATEGORIES } from "@/lib/types";
import { categoryHref } from "./category-circles";
import { Logo } from "./logo";
import { SearchBar, type SearchEntry } from "./search-bar";

export function Header({ entries }: { entries: SearchEntry[] }) {
  const count = useCart().items.reduce((n, i) => n + i.qty, 0);

  return (
    <header className="site-header sticky top-0 z-40 bg-white shadow-sm">
      <p className="bg-leaf px-3 py-1.5 text-center text-xs font-medium text-white sm:text-sm">
        Free Delivery in Trichy on orders ₹499 &amp; above | Safe Pan-Tamil Nadu &amp; Outstation Shipping
      </p>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
        <Link href="/" className="flex items-center gap-2">
          <Logo />
          <span className="hidden leading-tight sm:block">
            <span className="block text-xs text-bronze">Diary Saha&apos;s</span>
            <span className="block text-lg font-extrabold tracking-tight">HAPPY LEAF</span>
              <span className="block text-[10px] font-semibold uppercase tracking-widest text-leaf">Nursery</span>
          </span>
        </Link>
        <div className="order-last w-full md:order-none md:mx-4 md:w-auto md:flex-1">
          <SearchBar entries={entries} />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/track"
            className="flex items-center gap-1.5 rounded-full border border-bronze px-3 py-2 text-sm font-semibold hover:bg-bronze/10"
          >
            <PackageSearch className="size-4 text-bronze" aria-hidden /> Track Order
          </Link>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open cart, ${count} items`}
            className="relative cursor-pointer rounded-full p-2 hover:bg-offwhite"
          >
            <ShoppingBag className="size-6" aria-hidden />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 min-w-5 rounded-full bg-leaf px-1 text-center text-xs font-bold leading-5 text-white">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>
      <nav aria-label="Categories" className="border-t border-soil/10">
        <ul className="mx-auto flex max-w-6xl gap-6 overflow-x-auto whitespace-nowrap px-4 py-2 text-sm font-medium md:justify-center">
          <li><Link href="/plants" className="hover:text-leaf">All Plants</Link></li>
          {CATEGORIES.map((c) => (
            <li key={c}><Link href={categoryHref(c)} className="hover:text-leaf">{c}</Link></li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
