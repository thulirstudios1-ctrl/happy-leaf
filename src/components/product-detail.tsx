"use client";

import { Droplets, PawPrint, Sprout, Sun } from "lucide-react";
import { useState } from "react";
import { unitsInCart, useCart } from "@/lib/cart-store";
import { formatPrice } from "@/lib/shop";
import type { Plant, Size } from "@/lib/types";
import { AddToCartButton } from "./add-to-cart";
import { PlantImage } from "./plant-image";
import { Quantity } from "./quantity";
import { SizePills } from "./size-pills";

export function ProductDetail({ plant }: { plant: Plant }) {
  const [size, setSize] = useState<Size>("Small");
  const [qty, setQty] = useState(1);
  const { items } = useCart();
  const available = Math.max(0, plant.stockQty - unitsInCart(items, plant.code));
  const amount = Math.max(1, Math.min(qty, available));
  const care = [
    { icon: Sun, title: "Light", text: plant.sunlight },
    { icon: Droplets, title: "Water", text: plant.watering },
    { icon: Sprout, title: "Care Tip", text: plant.careTip },
    {
      icon: PawPrint,
      title: "Pets",
      text: plant.sunlight === "N/A" ? "N/A" : plant.petFriendly ? "Pet friendly" : "Keep away from pets",
    },
  ].filter((c) => c.text && c.text !== "N/A");

  return (
    <>
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <div className="relative aspect-square overflow-hidden rounded-3xl bg-white">
            <PlantImage src={plant.image} alt={plant.name} sizes="(min-width: 768px) 50vw, 100vw" priority />
          </div>
          <p className="mt-2 text-center text-xs text-soil/50">Representative photo</p>
        </div>
        <div className="flex flex-col gap-4">
          <p className="text-sm font-medium text-bronze">{plant.category} · {plant.code}</p>
          <h1 className="text-3xl font-bold">{plant.name}</h1>
          <p lang="ta" className="text-lg text-bronze">{plant.tamilName}</p>
          <p className="text-3xl font-extrabold" aria-live="polite">{formatPrice(plant.prices[size])}</p>
          <SizePills plant={plant} value={size} onChange={setSize} showPrices />
          <p className="text-sm text-soil/60">{plant.inStock ? `${plant.stockQty} in stock` : "Out of stock"}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Quantity label={plant.name} value={amount} min={1} max={available} onChange={setQty} />
            <AddToCartButton plant={plant} size={size} qty={amount} className="flex-1 py-3" />
          </div>
        </div>
      </div>
      {care.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold">Care guide</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {care.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-soil/10 bg-white p-4">
                <Icon className="mb-2 size-6 text-leaf" aria-hidden />
                <h3 className="font-semibold">{title}</h3>
                <p className="text-sm text-soil/70">{text}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
