import { Clock, MapPin, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { BUSINESS, directionsLink, phoneLink, whatsappLink } from "@/lib/business";
import { CATEGORIES } from "@/lib/types";
import { categoryHref } from "./category-circles";
import { Logo } from "./logo";

export function Footer() {
  return (
    <footer className="site-footer mt-16 bg-soil pb-24 text-offwhite">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <span className="inline-block rounded-xl bg-white p-2"><Logo /></span>
          <p className="font-bold">{BUSINESS.name}</p>
          <p className="text-sm text-offwhite/70">
            <a href={BUSINESS.instagramUrl} target="_blank" rel="noopener noreferrer" className="underline">Instagram {BUSINESS.instagram}</a>
          </p>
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
        <address className="space-y-3 text-sm not-italic">
          <h2 className="text-base font-semibold text-bronze">Visit or contact us</h2>
          <p className="flex gap-2">
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
            <a href={directionsLink} target="_blank" rel="noopener noreferrer" className="hover:underline">{BUSINESS.address}</a>
          </p>
          <p className="flex gap-2"><Clock className="mt-0.5 size-4 shrink-0" aria-hidden /> {BUSINESS.hours}</p>
          <p className="flex gap-2">
            <Phone className="mt-0.5 size-4 shrink-0" aria-hidden />
            <a href={phoneLink} className="hover:underline">{BUSINESS.phone}</a>
          </p>
          <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-leaf px-4 py-2 font-semibold text-white">
            <MessageCircle className="size-4" aria-hidden /> WhatsApp us
          </a>
        </address>
      </div>
      <p className="px-4 text-center text-xs text-offwhite/50">Plant photos are representative.</p>
    </footer>
  );
}
