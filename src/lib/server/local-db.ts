import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { demoAllowed } from "./env";

// JSON files in .data/ stand in for Supabase during local testing.
const DIR = path.join(process.cwd(), ".data");
const shared = globalThis as unknown as { happyLeafWrites?: Promise<unknown> };

export async function readLocal<T>(name: string, initial: () => T): Promise<T> {
  try {
    return JSON.parse(await readFile(path.join(DIR, `${name}.json`), "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return initial();
    throw error;
  }
}

/** Serialised read-modify-write, so concurrent requests cannot lose updates. */
export function updateLocal<T, R>(name: string, initial: () => T, change: (data: T) => R): Promise<R> {
  if (!demoAllowed()) {
    throw new Error("Supabase is not configured. Set the Supabase keys, or ALLOW_DEMO_MODE=true to test locally.");
  }
  const run = async () => {
    const data = await readLocal(name, initial);
    const result = change(data);
    await mkdir(DIR, { recursive: true });
    const file = path.join(DIR, `${name}.json`);
    await writeFile(`${file}.tmp`, JSON.stringify(data, null, 2));
    await rename(`${file}.tmp`, file);
    return result;
  };
  const next = (shared.happyLeafWrites ?? Promise.resolve()).then(run, run);
  shared.happyLeafWrites = next;
  return next;
}
