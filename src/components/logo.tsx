import Image from "next/image";
import { BUSINESS } from "@/lib/business";

/** Crops the white margin around the shield in public/logo.jpg. */
export function Logo() {
  return (
    <span className="relative block h-16 w-11 shrink-0 overflow-hidden">
      <Image
        src="/logo.jpg"
        alt={`${BUSINESS.name} logo`}
        width={80}
        height={80}
        className="absolute left-1/2 top-1/2 size-20 max-w-none -translate-x-1/2 -translate-y-1/2"
      />
    </span>
  );
}
