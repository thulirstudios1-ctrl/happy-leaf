"use client";

import { useState } from "react";
import type { Plant } from "@/lib/types";
import { ProductGrid } from "./product-card";

const PAGE = 24;

export function PagedGrid({ plants }: { plants: Plant[] }) {
  const [count, setCount] = useState(PAGE);

  return (
    <>
      <ProductGrid plants={plants.slice(0, count)} />
      {count < plants.length && (
        <button
          type="button"
          onClick={() => setCount(count + PAGE)}
          className="mx-auto mt-8 block cursor-pointer rounded-full border border-leaf px-6 py-2 font-semibold text-leaf hover:bg-leaf hover:text-white"
        >
          Show more ({plants.length - count} left)
        </button>
      )}
    </>
  );
}
