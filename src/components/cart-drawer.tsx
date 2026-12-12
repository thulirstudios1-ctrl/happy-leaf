"use client";

import { Trash2, Truck, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { setCartOpen, setQty, unitsInCart, useCart } from "@/lib/cart-store";
import { FREE_DELIVERY_THRESHOLD, formatPrice } from "@/lib/shop";
import { PlantImage } from "./plant-image";
import { Quantity } from "./quantity";

export function CartDrawer() {
  const { items, open } = useCart();
  const ref = useRef<HTMLDialogElement>(null);
  const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
  const remaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

  // A modal <dialog> provides the focus trap, Escape key and backdrop.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label="Shopping cart"
      onClose={() => setCartOpen(false)}
      onClick={(e) => e.target === e.currentTarget && setCartOpen(false)}
      className="cart-drawer m-0 ml-auto h-dvh max-h-none w-full max-w-md bg-offwhite p-0 text-soil backdrop:bg-soil/50"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-soil/10 bg-white px-4 py-3">
          <h2 className="text-lg font-bold">Your Cart</h2>
          <button type="button" aria-label="Close cart" onClick={() => setCartOpen(false)} className="cursor-pointer p-1">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <p className="text-soil/60">Your cart is empty.</p>
            <Link href="/plants" onClick={() => setCartOpen(false)} className="rounded-full bg-leaf px-6 py-2 font-semibold text-white">
              Shop Plants
            </Link>
          </div>
        ) : (
          <>
            <div className="border-b border-soil/10 bg-white px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-medium" aria-live="polite">
                <Truck className="size-4 text-leaf" aria-hidden />
                {remaining
                  ? `Add ${formatPrice(remaining)} more for free Trichy delivery`
                  : "You have free delivery in Trichy (620xxx)!"}
              </p>
              <div
                role="progressbar"
                aria-label="Progress to free Trichy delivery"
                aria-valuemin={0}
                aria-valuemax={FREE_DELIVERY_THRESHOLD}
                aria-valuenow={Math.min(subtotal, FREE_DELIVERY_THRESHOLD)}
                className="mt-2 h-2 overflow-hidden rounded-full bg-soil/10"
              >
                <div
                  className="h-full rounded-full bg-leaf transition-all"
                  style={{ width: `${Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100)}%` }}
                />
              </div>
            </div>

            <ul className="flex-1 space-y-3 overflow-y-auto p-4">
              {items.map((item) => (
                <li key={`${item.code}-${item.size}`} className="flex gap-3 rounded-xl bg-white p-3">
                  <span className="relative size-16 shrink-0 overflow-hidden rounded-lg">
                    <PlantImage src={item.image} alt="" sizes="64px" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-snug">{item.name}</p>
                    <p className="text-xs text-soil/60">{item.size} · {formatPrice(item.price)}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <Quantity
                        label={`${item.name}, ${item.size}`}
                        value={item.qty}
                        max={item.stockQty - (unitsInCart(items, item.code) - item.qty)}
                        onChange={(qty) => setQty(item.code, item.size, qty)}
                      />
                      <span className="text-sm font-bold">{formatPrice(item.price * item.qty)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${item.name}, ${item.size}`}
                    onClick={() => setQty(item.code, item.size, 0)}
                    className="cursor-pointer self-start p-1 text-soil/40 hover:text-red-600"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>

            <div className="space-y-2 border-t border-soil/10 bg-white p-4">
              <p className="flex justify-between text-base font-bold">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </p>
              <Link
                href="/checkout"
                onClick={() => setCartOpen(false)}
                className="block w-full rounded-full bg-leaf py-3 text-center font-semibold text-white hover:bg-leaf/90"
              >
                Checkout
              </Link>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
