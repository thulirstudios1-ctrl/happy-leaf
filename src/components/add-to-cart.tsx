"use client";

import { Check, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { addToCart, unitsInCart, useCart } from "@/lib/cart-store";
import type { Plant, Size } from "@/lib/types";

type Props = { plant: Plant; size: Size; qty?: number; className?: string };

export function AddToCartButton({ plant, size, qty = 1, className = "" }: Props) {
  const { items } = useCart();
  const [added, setAdded] = useState(false);
  const soldOut = !plant.inStock;
  const maxed = !soldOut && unitsInCart(items, plant.code) >= plant.stockQty;

  return (
    <button
      type="button"
      disabled={soldOut || maxed}
      onClick={() => {
        if (!addToCart(plant, size, qty)) return;
        setAdded(true);
        setTimeout(() => setAdded(false), 1500);
      }}
      className={`flex cursor-pointer items-center justify-center gap-2 rounded-full bg-leaf px-4 py-2 text-sm font-semibold text-white transition hover:bg-leaf/90 disabled:cursor-not-allowed disabled:bg-soil/30 ${className}`}
    >
      {added ? <Check className="size-4" aria-hidden /> : <ShoppingBag className="size-4" aria-hidden />}
      <span aria-live="polite">
        {soldOut ? "Out of stock" : added ? "Added" : maxed ? "All stock in cart" : "Add to Cart"}
      </span>
    </button>
  );
}
