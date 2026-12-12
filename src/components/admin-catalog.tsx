"use client";

import { Download, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CATEGORIES, type PlantRow } from "@/lib/types";
import { adminPatch, button, field } from "./admin-api";

const PRICES = [["price_small", "Small ₹"], ["price_medium", "Medium ₹"], ["price_large", "Large ₹"], ["stock_qty", "Stock"]] as const;
const DETAILS = [["name", "English name"], ["tamil_name", "Tamil name"], ["sunlight", "Sunlight"], ["watering", "Watering"], ["care_tip", "Care tip"], ["image_url", "Image URL (https)"]] as const;

function PlantEditor({ row }: { row: PlantRow }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Record<string, string | boolean>>({});
  const [message, setMessage] = useState("");
  const value = (key: keyof PlantRow) => String(draft[key] ?? row[key] ?? "");
  const flag = (key: "in_stock" | "pet_friendly") => Boolean(draft[key] ?? row[key]);
  const set = (key: string, v: string | boolean) => setDraft((d) => ({ ...d, [key]: v }));

  async function save(changes: Record<string, unknown>) {
    const error = await adminPatch(`/api/admin/catalog/${row.plant_code}`, changes);
    setMessage(error || "Saved");
    if (!error) {
      setDraft({});
      router.refresh();
    }
  }

  return (
    <li className="rounded-xl border border-soil/10 bg-white p-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const changes: Record<string, unknown> = { ...draft };
          for (const [key] of PRICES) if (key in draft) changes[key] = draft[key] === "" ? null : Number(draft[key]);
          save(changes);
        }}
      >
        <div className="flex flex-wrap items-end gap-2">
          <p className="min-w-48 flex-1 text-sm">
            <span className="font-semibold">{row.name}</span>
            <span className="block text-xs text-soil/60">{row.plant_code} · {row.category}</span>
          </p>
          {PRICES.map(([key, label]) => (
            <label key={key} className="w-20 text-xs">
              {label}
              <input type="number" min={0} step={1} required value={value(key)} onChange={(e) => set(key, e.target.value)} className={field} />
            </label>
          ))}
          <label className="flex items-center gap-1 pb-2 text-sm">
            <input type="checkbox" checked={flag("in_stock")} onChange={(e) => save({ in_stock: e.target.checked })} /> In stock
          </label>
          <button type="submit" disabled={!Object.keys(draft).length} className={button}>Save</button>
        </div>
        <details className="mt-2">
          <summary className="cursor-pointer text-sm text-leaf">Edit details</summary>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {DETAILS.map(([key, label]) => (
              <label key={key} className="text-xs">
                {label}
                <input value={value(key)} maxLength={300} onChange={(e) => set(key, e.target.value)} className={field} />
              </label>
            ))}
            <label className="text-xs">
              Category
              <select value={value("category")} onChange={(e) => set("category", e.target.value)} className={field}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-1 text-sm">
              <input type="checkbox" checked={flag("pet_friendly")} onChange={(e) => set("pet_friendly", e.target.checked)} /> Pet friendly
            </label>
          </div>
        </details>
      </form>
      <p className="text-sm text-leaf" role="status">{message}</p>
    </li>
  );
}

function ExcelPanel() {
  const router = useRouter();
  const [mode, setMode] = useState<"update" | "replace">("update");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (mode === "replace" && !window.confirm("Replace the catalog? Plants that are not in this file will be permanently removed.")) return;
    setBusy(true);
    setMessage("Uploading…");
    try {
      const response = await fetch("/api/admin/catalog/import", { method: "POST", body: new FormData(form) });
      const data = (await response.json()) as { saved?: number; removed?: number; error?: string };
      setMessage(response.ok ? `Saved ${data.saved} plants, removed ${data.removed}.` : (data.error ?? "Upload failed."));
      if (response.ok) {
        form.reset();
        setMode("update");
        router.refresh();
      }
    } catch {
      setMessage("Upload failed. Check your connection.");
    }
    setBusy(false);
  }

  return (
    <section className="space-y-3 rounded-2xl border border-soil/10 bg-white p-4">
      <h2 className="font-bold">Excel catalog</h2>
      <a href="/api/admin/catalog/export" download className="inline-flex items-center gap-2 rounded-full border border-leaf px-4 py-1.5 text-sm font-semibold text-leaf">
        <Download className="size-4" aria-hidden /> Download .xlsx
      </a>
      <form onSubmit={upload} className="flex flex-wrap items-center gap-3 text-sm">
        <input type="file" name="file" accept=".xlsx" required aria-label="Catalog file" />
        <select name="mode" value={mode} onChange={(e) => setMode(e.target.value as "update" | "replace")} aria-label="Upload mode" className={`${field} w-auto!`}>
          <option value="update">Add and update</option>
          <option value="replace">Replace whole catalog</option>
        </select>
        <button type="submit" disabled={busy} className={`${button} flex items-center gap-2`}>
          <Upload className="size-4" aria-hidden /> Upload
        </button>
      </form>
      <p className="text-sm" role="status">{message}</p>
      <p className="text-xs text-soil/60">Download first: the file is your current catalog and has the exact columns expected. Uploading overwrites stock numbers too.</p>
    </section>
  );
}

export function AdminCatalog({ rows }: { rows: PlantRow[] }) {
  const [query, setQuery] = useState("");
  const [count, setCount] = useState(25);
  const q = query.trim().toLowerCase();
  const matches = rows.filter((r) => !q || `${r.plant_code} ${r.name} ${r.tamil_name} ${r.category}`.toLowerCase().includes(q));

  return (
    <div className="space-y-3">
      <ExcelPanel />
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${rows.length} plants`} aria-label="Search catalog" className={field} />
      <ul className="space-y-2">
        {matches.slice(0, count).map((row) => (
          <PlantEditor key={row.plant_code} row={row} />
        ))}
      </ul>
      {count < matches.length && (
        <button type="button" onClick={() => setCount(count + 25)} className={`${button} mx-auto block`}>
          Show more ({matches.length - count} left)
        </button>
      )}
    </div>
  );
}
