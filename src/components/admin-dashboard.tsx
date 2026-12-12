"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { PlantRow } from "@/lib/types";
import { AdminCatalog } from "./admin-catalog";
import { AdminOrders, type AdminOrder } from "./admin-orders";

export function AdminDashboard({ orders, rows }: { orders: AdminOrder[]; rows: PlantRow[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<"Orders" | "Catalog">("Orders");

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 border-b border-soil/10">
        <h1 className="mr-auto text-xl font-bold">Happy Leaf Admin</h1>
        {(["Orders", "Catalog"] as const).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
            className={`cursor-pointer border-b-4 px-2 py-2 font-semibold ${tab === name ? "border-leaf text-leaf" : "border-transparent"}`}
          >
            {name}
          </button>
        ))}
        <button
          type="button"
          onClick={async () => {
            await fetch("/api/admin/login", { method: "DELETE" });
            router.refresh();
          }}
          className="cursor-pointer text-sm underline"
        >
          Sign out
        </button>
      </div>
      {tab === "Orders" ? <AdminOrders orders={orders} /> : <AdminCatalog rows={rows} />}
    </div>
  );
}
