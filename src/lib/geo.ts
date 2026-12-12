import { BUSINESS } from "./business";

export type Point = { lat: number; lng: number };

// Where rides start. The env variables override the listed spot.
export const NURSERY: Point = {
  lat: Number(process.env.NEXT_PUBLIC_NURSERY_LAT) || BUSINESS.lat,
  lng: Number(process.env.NEXT_PUBLIC_NURSERY_LNG) || BUSINESS.lng,
};

// Stand-in for customers who haven't pinned a spot (Trichy city centre). Never stored on an order.
export const TRICHY_DEFAULT_PIN: Point = { lat: 10.805, lng: 78.6856 };

export function distanceKm(a: Point, b: Point) {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Rough minutes by two-wheeler: roads are ~1.3x the straight line, at 20 km/h. */
export const rideMinutes = (from: Point, to: Point) => Math.max(2, Math.ceil(((distanceKm(from, to) * 1.3) / 20) * 60));
