import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminDashboard } from "@/components/admin-dashboard";
import { AdminLogin } from "@/components/admin-login";
import { isAdmin, riderKey } from "@/lib/server/auth";
import { loadRows } from "@/lib/server/catalog";
import { listOrders } from "@/lib/server/orders";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

async function Admin() {
  await connection();
  if (!(await isAdmin())) return <AdminLogin defaultPin={!process.env.ADMIN_PIN} />;

  const [orders, rows] = await Promise.all([listOrders(), loadRows()]);
  return <AdminDashboard orders={orders.map((o) => ({ ...o, riderKey: riderKey(o.order_number) }))} rows={rows} />;
}

export default function AdminPage() {
  return (
    <div data-bare className="mx-auto max-w-5xl px-4 py-6">
      <Suspense fallback={<p className="py-24 text-center text-soil/60">Loading…</p>}>
        <Admin />
      </Suspense>
    </div>
  );
}
