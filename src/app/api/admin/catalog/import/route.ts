import { revalidateTag } from "next/cache";
import { parseCatalog } from "@/lib/catalog-file";
import { isAdmin } from "@/lib/server/auth";
import { importRows } from "@/lib/server/catalog";

const MAX_BYTES = 2 * 1024 * 1024;
const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(request: Request) {
  if (!(await isAdmin())) return fail("Sign in again.", 401);
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || !file.name.toLowerCase().endsWith(".xlsx")) return fail("Choose an .xlsx file.");
  if (file.size > MAX_BYTES) return fail("The file is larger than 2 MB.");

  let rows;
  try {
    rows = parseCatalog(Buffer.from(await file.arrayBuffer()));
  } catch (error) {
    return fail(error instanceof Error ? error.message : "The file could not be read.");
  }

  try {
    const result = await importRows(rows, form!.get("mode") === "replace" ? "replace" : "update");
    return Response.json(result);
  } catch (error) {
    console.error(error);
    return fail("The import failed part-way. Fix the problem and upload the file again.", 500);
  } finally {
    revalidateTag("plants", { expire: 0 });
  }
}
