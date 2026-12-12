import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import { demoAllowed } from "./env";

export const ADMIN_COOKIE = "hl_admin";
export const SESSION_SECONDS = 8 * 60 * 60;

function secret(): string {
  const configured = process.env.APP_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (configured) return configured;
  if (!demoAllowed()) throw new Error("Set APP_SECRET to sign rider links and admin sessions.");

  const file = path.join(process.cwd(), ".data", "secret");
  try {
    return readFileSync(file, "utf8");
  } catch {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, randomBytes(32).toString("hex"), { flag: "wx" });
    return readFileSync(file, "utf8");
  }
}

const sign = (value: string) => createHmac("sha256", secret()).update(value).digest("base64url");

export function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Lets only the holder of the admin-shared link act as an order's rider. */
export const riderKey = (orderNumber: string) => sign(`rider:${orderNumber}`).slice(0, 24);

export const adminPin = () => process.env.ADMIN_PIN || (demoAllowed() ? "1234" : null);

export function createSession() {
  const expires = Date.now() + SESSION_SECONDS * 1000;
  return `${expires}.${sign(`admin:${expires}:${adminPin()}`)}`;
}

export async function isAdmin() {
  const [expires, signature] = (await cookies()).get(ADMIN_COOKIE)?.value.split(".") ?? [];
  const pin = adminPin();
  if (!pin || !signature || !(Number(expires) > Date.now())) return false;
  return safeEqual(signature, sign(`admin:${expires}:${pin}`));
}

const attempts = new Map<string, { count: number; reset: number }>();

/** Small in-memory limiter; each server instance counts separately. */
export function rateLimited(request: Request, bucket: string, max: number, windowMs = 10 * 60_000) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.reset < now) {
    attempts.set(key, { count: 1, reset: now + windowMs });
    return false;
  }
  return ++entry.count > max;
}
