import { cookies } from "next/headers";
import { ADMIN_COOKIE, SESSION_SECONDS, adminPin, createSession, rateLimited, safeEqual } from "@/lib/server/auth";

export async function POST(request: Request) {
  if (rateLimited(request, "admin-login", 8)) {
    return Response.json({ error: "Too many attempts. Wait ten minutes." }, { status: 429 });
  }
  const expected = adminPin();
  if (!expected) return Response.json({ error: "Set ADMIN_PIN to enable the admin panel." }, { status: 503 });

  const body = (await request.json().catch(() => null)) as { pin?: unknown } | null;
  if (typeof body?.pin !== "string" || !safeEqual(body.pin, expected)) {
    return Response.json({ error: "Wrong PIN." }, { status: 401 });
  }
  (await cookies()).set(ADMIN_COOKIE, createSession(), {
    httpOnly: true,
    sameSite: "strict",
    secure: new URL(request.url).protocol === "https:",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  return Response.json({ ok: true });
}

export async function DELETE() {
  (await cookies()).delete(ADMIN_COOKIE);
  return Response.json({ ok: true });
}
