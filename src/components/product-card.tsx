"use client";

import Link from "next/link";
import { useState } from "react";
import { formatPrice } from "@/lib/shop";
import type { Plant, Size } from "@/lib/types";
import { AddToCartButton } from "./add-to-cart";
import { CareBadges } from "./care-badges";
import { PlantImage } from "./plant-image";
import { SizePills } from "./size-pills";

export function ProductCard({ plant }: { plant: Plant }) {
  const [size, setSize] = useState<Size>("Small");

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-soil/10 bg-white transition hover:shadow-lg">
      <Link href={`/plants/${plant.code}`} className="relative block aspect-square bg-offwhite">
        <PlantImage
          src={plant.image}
          alt={plant.name}
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          className="transition duration-300 group-hover:scale-105"
        />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div>
          <h3 className="text-sm font-semibold leading-snug">
            <Link href={`/plants/${plant.code}`} className="hover:text-leaf">{plant.name}</Link>
          </h3>
          <p lang="ta" className="text-xs text-bronze">{plant.tamilName}</p>
        </div>
        <CareBadges plant={plant} />
        <div className="mt-auto space-y-2">
          <p className="text-lg font-bold" aria-live="polite">{formatPrice(plant.prices[size])}</p>
          <SizePills plant={plant} value={size} onChange={setSize} />
          <AddToCartButton plant={plant} size={size} className="w-full" />
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ plants }: { plants: Plant[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
      {plants.map((plant) => (
        <ProductCard key={plant.code} plant={plant} />
      ))}
    </div>
  );
}
