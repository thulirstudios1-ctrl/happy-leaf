import { connection } from "next/server";
import { getOrder } from "@/lib/server/orders";
import { trackingView } from "@/lib/server/tracking";

export async function GET(_request: Request, { params }: RouteContext<"/api/track/[orderNumber]">) {
  await connection();
  const order = await getOrder((await params).orderNumber);
  if (!order) return Response.json({ error: "Order not found." }, { status: 404 });
  return Response.json(trackingView(order), { headers: { "Cache-Control": "no-store" } });
}
