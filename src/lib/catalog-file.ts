import { readFileSync } from "node:fs";
import path from "node:path";
import * as XLSX from "xlsx";
import type { PlantRow } from "./types";

export const FILE = "Happy_Leaf_200_Plants_Catalog.xlsx";
export const SHEET = "Plants_200_Catalog";
const MAX_ROWS = 2000;

export const COLUMNS = {
  plant_code: "Plant ID",
  name: "English Name",
  tamil_name: "Tamil / Local Name",
  category: "Category",
  price_small: "Price Small (₹)",
  price_medium: "Price Medium (₹)",
  price_large: "Price Large (₹)",
  sunlight: "Sunlight",
  watering: "Watering",
  pet_friendly: "Pet Friendly",
  stock_qty: "Stock Qty",
  in_stock: "In Stock",
  care_tip: "Care Tip",
  image_url: "Image URL",
} as const;

type Row = Record<string, unknown>;

function text(row: Row, column: string, line: number): string {
  const value = String(row[column] ?? "").trim();
  if (!value) throw new Error(`Row ${line}: "${column}" is empty`);
  return value;
}

function count(row: Row, column: string, line: number): number {
  const value = Number(text(row, column, line));
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`Row ${line}: "${column}" must be a non-negative whole number`);
  }
  return value;
}

function yesNo(row: Row, column: string, line: number): boolean {
  const value = text(row, column, line).toLowerCase();
  if (value !== "yes" && value !== "no") {
    throw new Error(`Row ${line}: "${column}" must be Yes or No`);
  }
  return value === "yes";
}

/** Parses and validates a whole workbook; any bad row rejects the file. */
export function parseCatalog(data: Buffer): PlantRow[] {
  const workbook = XLSX.read(data);
  const sheet = workbook.Sheets[SHEET];
  if (!sheet) throw new Error(`Sheet "${SHEET}" not found`);

  const rows = XLSX.utils.sheet_to_json<Row>(sheet);
  if (!rows.length) throw new Error("The sheet has no plants");
  if (rows.length > MAX_ROWS) throw new Error(`The sheet has more than ${MAX_ROWS} rows`);

  const C = COLUMNS;
  // The image column is optional; leave stored images alone when it is absent.
  const hasImages = C.image_url in (XLSX.utils.sheet_to_json<Row>(sheet, { defval: "" })[0] ?? {});
  const seen = new Set<string>();

  return rows.map((row, index) => {
    const line = index + 2; // row 1 is the header
    const code = text(row, C.plant_code, line).toUpperCase();
    if (!/^[A-Z0-9-]{1,20}$/.test(code)) throw new Error(`Row ${line}: "${C.plant_code}" may only use letters, digits and -`);
    if (seen.has(code)) throw new Error(`Row ${line}: ${code} appears more than once`);
    seen.add(code);

    const image = String(row[C.image_url] ?? "").trim();
    if (image && !image.startsWith("https://")) throw new Error(`Row ${line}: "${C.image_url}" must start with https://`);

    return {
      plant_code: code,
      name: text(row, C.name, line),
      tamil_name: text(row, C.tamil_name, line),
      category: text(row, C.category, line),
      price_small: count(row, C.price_small, line),
      price_medium: count(row, C.price_medium, line),
      price_large: count(row, C.price_large, line),
      sunlight: text(row, C.sunlight, line),
      watering: text(row, C.watering, line),
      pet_friendly: yesNo(row, C.pet_friendly, line),
      stock_qty: count(row, C.stock_qty, line),
      in_stock: yesNo(row, C.in_stock, line),
      care_tip: text(row, C.care_tip, line),
      ...(hasImages ? { image_url: image || null } : {}),
    };
  });
}

export function buildCatalog(rows: PlantRow[]): Buffer {
  const keys = Object.keys(COLUMNS) as (keyof typeof COLUMNS)[];
  const sheet = XLSX.utils.json_to_sheet(
    rows.map((row) =>
      Object.fromEntries(
        keys.map((key) => {
          const value = row[key];
          return [COLUMNS[key], typeof value === "boolean" ? (value ? "Yes" : "No") : (value ?? "")];
        }),
      ),
    ),
    { header: keys.map((key) => COLUMNS[key]) },
  );
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, SHEET);
  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

/** The catalog shipped with the project. */
export const readCatalog = () => parseCatalog(readFileSync(path.join(process.cwd(), FILE)));
