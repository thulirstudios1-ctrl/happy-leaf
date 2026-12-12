import type { Point } from "./geo";

// Address lookup on OpenStreetMap Nominatim, India only. Its usage policy allows one request a
// second with a referrer, so calls are queued, spaced and cached: https://operations.osmfoundation.org/policies/nominatim/

export type Match = Point & { precision: "street" | "area" | "city" };
export type Query = { address?: string; city?: string; pincode: string };

const cache = new Map<string, Point | null>();
let queue: Promise<unknown> = Promise.resolve();

function search(params: Record<string, string>, stale: () => boolean): Promise<Point | null> {
  const query = new URLSearchParams({ ...params, countrycodes: "in", format: "jsonv2", limit: "1" }).toString();
  const run = queue.then(async () => {
    const known = cache.get(query);
    if (known !== undefined || stale()) return known ?? null;
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?${query}`, {
        // The origin only: tracking page URLs hold the order number.
        referrerPolicy: "origin",
      });
      if (!response.ok) return null;
      const [hit] = (await response.json()) as { lat: string; lon: string }[];
      const found = hit ? { lat: Number(hit.lat), lng: Number(hit.lon) } : null;
      cache.set(query, found);
      return found;
    } catch {
      return null;
    } finally {
      await new Promise((resolve) => setTimeout(resolve, 1100));
    }
  });
  queue = run;
  return run;
}

/** Street names for the lookup, without door numbers: they rarely match and need not be sent. */
const streets = (address: string) =>
  address
    .split(/[,\n]+/)
    .map((part) => part.replace(/^\s*(?:(?:door|flat|plot|house|d)?\.?\s*no\.?\s*)?[#\d][\w/-]*\s*/i, "").trim())
    .filter((part) => part.length > 2);

/** The closest match for an Indian address: the street, then the locality, pincode and city. */
export async function geocode({ address = "", city = "", pincode }: Query, stale: () => boolean = () => false): Promise<Match | null> {
  const parts = streets(address);
  const town = city.trim();
  const attempts: [Match["precision"], Record<string, string>][] = [];
  if (parts.length && town) attempts.push(["street", { q: [...parts, town].join(", ") }]);
  if (parts.length > 1 && town) attempts.push(["area", { q: `${parts.at(-1)}, ${town}` }]);
  attempts.push(["area", { postalcode: pincode }]);
  if (town) attempts.push(["city", { q: town }]);

  for (const [precision, params] of attempts) {
    const found = await search(params, stale);
    if (stale()) return null;
    if (found) return { ...found, precision };
  }
  return null;
}
