/**
 * Upserts the plant catalog into Supabase, keyed on plant_code.
 *
 *   npm run import:plants              import into Supabase
 *   npm run import:plants -- --dry-run validate the spreadsheet only
 *
 * image_url is never sent, so images added later survive a re-import.
 * stock_qty and in_stock ARE overwritten with the spreadsheet values.
 */
import { createClient } from "@supabase/supabase-js";
import { FILE, readCatalog } from "../src/lib/catalog-file";

const BATCH_SIZE = 50;

async function main() {
  const plants = readCatalog();
  console.log(`Read ${plants.length} plants from ${FILE}`);

  if (process.argv.includes("--dry-run")) {
    console.log("Dry run: nothing written. First row:", plants[0]);
    return;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
  }

  const supabase = createClient(url, key, { auth: { persistSession: false } });

  for (let start = 0; start < plants.length; start += BATCH_SIZE) {
    const batch = plants.slice(start, start + BATCH_SIZE);
    const { error } = await supabase.from("plants").upsert(batch, { onConflict: "plant_code" });
    if (error) throw new Error(`Upsert failed at row ${start + 2}: ${error.message}`);
    console.log(`Upserted ${start + batch.length}/${plants.length}`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
