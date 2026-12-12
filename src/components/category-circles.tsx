import { Amphora, Cherry, Flower2, Leaf, Shovel, Sprout } from "lucide-react";
import Link from "next/link";
import { CATEGORIES } from "@/lib/types";

const ICONS = [Leaf, Flower2, Sprout, Cherry, Amphora, Shovel];

export const categoryHref = (category: string) => `/plants?category=${encodeURIComponent(category)}`;

export function CategoryCircles({ active }: { active?: string }) {
  return (
    <nav aria-label="Shop by category" className="flex gap-4 overflow-x-auto pb-2 sm:justify-center sm:gap-8">
      {CATEGORIES.map((category, i) => {
        const Icon = ICONS[i];
        const selected = category === active;
        return (
          <Link
            key={category}
            href={categoryHref(category)}
            aria-current={selected ? "page" : undefined}
            className="group flex w-20 shrink-0 flex-col items-center gap-2 text-center sm:w-24"
          >
            <span
              className={`flex size-16 items-center justify-center rounded-full border-2 transition group-hover:border-leaf sm:size-20 ${
                selected ? "border-leaf bg-leaf text-white" : "border-bronze/30 bg-white text-leaf"
              }`}
            >
              <Icon className="size-7 sm:size-8" aria-hidden />
            </span>
            <span className="text-xs font-medium leading-tight">{category}</span>
          </Link>
        );
      })}
    </nav>
  );
}
