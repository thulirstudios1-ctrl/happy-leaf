import { revalidateTag } from "next/cache";
import { isAdmin } from "@/lib/server/auth";
import { updateRow } from "@/lib/server/catalog";
import { CATEGORIES, type PlantRow } from "@/lib/types";

const fail = (error: string, status = 400) => Response.json({ error }, { status });

const TEXT = ["name", "tamil_name", "sunlight", "watering", "care_tip"] as const;
const NUMBERS = ["price_small", "price_medium", "price_large", "stock_qty"] as const;
const FLAGS = ["in_stock", "pet_friendly"] as const;

export async function PATCH(request: Request, { params }: RouteContext<"/api/admin/catalog/[code]">) {
  if (!(await isAdmin())) return fail("Sign in again.", 401);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return fail("Nothing to update.");
  const patch: Record<string, unknown> = {};

  for (const key of TEXT) {
    if (!(key in body)) continue;
    const value = body[key];
    if (typeof value !== "string" || !value.trim() || value.length > 300) return fail(`${key} is required.`);
    patch[key] = value.trim();
  }
  for (const key of NUMBERS) {
    if (!(key in body)) continue;
    const value = body[key];
    if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 1_000_000) {
      return fail(`${key} must be a whole number of 0 or more.`);
    }
    patch[key] = value;
  }
  for (const key of FLAGS) {
    if (key in body) patch[key] = body[key] === true;
  }
  if ("category" in body) {
    if (!CATEGORIES.includes(body.category as (typeof CATEGORIES)[number])) return fail("Unknown category.");
    patch.category = body.category;
  }
  if ("image_url" in body) {
    const url = typeof body.image_url === "string" ? body.image_url.trim() : "";
    if (url && !url.startsWith("https://")) return fail("The image link must start with https://");
    patch.image_url = url || null;
  }
  if (!Object.keys(patch).length) return fail("Nothing to update.");

  try {
    if (!(await updateRow((await params).code, patch as Partial<PlantRow>))) return fail("Plant not found.", 404);
  } catch (error) {
    console.error(error);
    return fail("The plant could not be saved.", 500);
  }
  revalidateTag("plants", { expire: 0 });
  return Response.json({ ok: true });
}
