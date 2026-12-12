import { connection } from "next/server";
import { buildCatalog } from "@/lib/catalog-file";
import { isAdmin } from "@/lib/server/auth";
import { loadRows } from "@/lib/server/catalog";

export async function GET() {
  await connection();
  if (!(await isAdmin())) return Response.json({ error: "Sign in again." }, { status: 401 });
  const file = buildCatalog(await loadRows());
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="happy-leaf-catalog-${new Date().toISOString().slice(0, 10)}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
