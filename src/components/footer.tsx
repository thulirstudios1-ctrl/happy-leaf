import Link from "next/link";
import { CATEGORIES } from "@/lib/types";
import { categoryHref } from "./category-circles";
import { Logo } from "./logo";

export function Footer() {
  return (
    <footer className="site-footer mt-16 bg-soil pb-24 text-offwhite">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div className="space-y-3">
          <span className="inline-block rounded-xl bg-white p-2"><Logo /></span>
          <p className="font-bold">Diary SAHA-win HAPPY LEAF</p>
          <p className="text-sm text-offwhite/70">Plant nursery, Tiruchirappalli.</p>
        </div>
        <div>
          <h2 className="mb-3 font-semibold text-bronze">Shop</h2>
          <ul className="space-y-1.5 text-sm">
            {CATEGORIES.map((c) => (
              <li key={c}><Link href={categoryHref(c)} className="hover:underline">{c}</Link></li>
            ))}
          </ul>
        </div>
        <div className="space-y-1.5 text-sm">
          <h2 className="mb-3 text-base font-semibold text-bronze">Delivery &amp; payment</h2>
          <p>Trichy (620xxx): local delivery with live tracking.</p>
          <p>Outstation: courier with AWB tracking.</p>
          <p>Online payment only.</p>
          <p><Link href="/track" className="underline">Track Order</Link></p>
        </div>
      </div>
      <p className="px-4 text-center text-xs text-offwhite/50">Plant photos are representative.</p>
    </footer>
  );
}
