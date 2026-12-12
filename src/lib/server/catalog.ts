import "server-only";
import { createClient } from "@supabase/supabase-js";
import { readCatalog } from "../catalog-file";
import type { PlantRow } from "../types";
import { database } from "./env";
import { readLocal, updateLocal } from "./local-db";

function reader() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : database();
}

/** Uncached catalog rows: Supabase, else local edits, else the spreadsheet. */
export async function loadRows(): Promise<PlantRow[]> {
  const db = reader();
  if (!db) return readLocal("catalog", readCatalog);
  const { data, error } = await db.from("plants").select("*").order("plant_code");
  if (error) throw new Error(`Could not load plants: ${error.message}`);
  return data as PlantRow[];
}

function writer() {
  const db = database();
  // Never write to a local file while the shop is reading from Supabase.
  if (!db && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    throw new Error("Set SUPABASE_SERVICE_ROLE_KEY to edit the catalog.");
  }
  return db;
}

export async function updateRow(code: string, patch: Partial<PlantRow>): Promise<boolean> {
  const db = writer();
  if (!db) {
    return updateLocal("catalog", readCatalog, (rows) => {
      const row = rows.find((r) => r.plant_code === code);
      if (row) Object.assign(row, patch);
      return Boolean(row);
    });
  }
  const { data, error } = await db.from("plants").update(patch).eq("plant_code", code).select("plant_code");
  if (error) throw new Error(error.message);
  return data.length > 0;
}

/** "update" adds and overwrites; "replace" also removes plants missing from the file. */
export async function importRows(rows: PlantRow[], mode: "update" | "replace") {
  const db = writer();
  const codes = new Set(rows.map((r) => r.plant_code));

  if (!db) {
    return updateLocal("catalog", readCatalog, (existing) => {
      const byCode = new Map(existing.map((r) => [r.plant_code, r]));
      const removed = mode === "replace" ? existing.filter((r) => !codes.has(r.plant_code)).length : 0;
      if (mode === "replace") existing.filter((r) => !codes.has(r.plant_code)).forEach((r) => byCode.delete(r.plant_code));
      rows.forEach((r) => byCode.set(r.plant_code, { ...byCode.get(r.plant_code), ...r }));
      existing.splice(0, existing.length, ...[...byCode.values()].sort((a, b) => a.plant_code.localeCompare(b.plant_code)));
      return { saved: rows.length, removed };
    });
  }

  for (let start = 0; start < rows.length; start += 100) {
    const { error } = await db.from("plants").upsert(rows.slice(start, start + 100), { onConflict: "plant_code" });
    if (error) throw new Error(error.message);
  }
  let removed = 0;
  if (mode === "replace") {
    const stale = (await loadRows()).map((r) => r.plant_code).filter((c) => !codes.has(c));
    if (stale.length) {
      const { error } = await db.from("plants").delete().in("plant_code", stale);
      if (error) throw new Error(error.message);
      removed = stale.length;
    }
  }
  return { saved: rows.length, removed };
}
