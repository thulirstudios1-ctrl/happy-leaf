import { cacheLife, cacheTag } from "next/cache";
import { placeholderImage } from "./images";
import { loadRows } from "./server/catalog";
import type { Plant, PlantRow } from "./types";

function toPlant(row: PlantRow): Plant {
  return {
    code: row.plant_code,
    name: row.name,
    tamilName: row.tamil_name ?? "",
    category: row.category,
    // Postgres numeric values can arrive as strings.
    prices: {
      Small: Number(row.price_small),
      Medium: Number(row.price_medium),
      Large: Number(row.price_large),
    },
    sunlight: row.sunlight ?? "N/A",
    watering: row.watering ?? "N/A",
    petFriendly: row.pet_friendly,
    stockQty: row.stock_qty,
    inStock: row.in_stock && row.stock_qty > 0,
    careTip: row.care_tip ?? "",
    image: row.image_url || placeholderImage(row.plant_code, row.name, row.category),
  };
}

/** Cached catalog for the storefront; admin edits clear the "plants" tag. */
export async function getPlants(): Promise<Plant[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300 });
  cacheTag("plants");
  return (await loadRows()).map(toPlant);
}
