"use client";

import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { NURSERY, type Point } from "@/lib/geo";

type Props = { customer: Point | null; approximate: boolean; rider: Point | null };
type Map = { L: typeof Leaflet; map: Leaflet.Map; customer?: Leaflet.Marker; rider?: Leaflet.Marker; route?: Leaflet.Polyline };

export const addTiles = (L: typeof Leaflet, map: Leaflet.Map) =>
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
    maxZoom: 19,
    // Tracking pages send no referrer (the URL holds the order number). Tiles get the site's origin only.
    referrerPolicy: "origin",
    attribution: 'Tiles &copy; <a href="https://www.esri.com">Esri</a> and its data providers',
  }).addTo(map);

export const pin = (L: typeof Leaflet, emoji: string, label: string) =>
  L.divIcon({
    className: "",
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    html: `<span role="img" aria-label="${label}" style="display:flex;width:36px;height:36px;align-items:center;justify-content:center;border-radius:50%;background:#fff;border:2px solid #2e7d32;box-shadow:0 2px 6px #0004;font-size:20px">${emoji}</span>`,
  });

export function TrackingMap({ customer, approximate, rider }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const state = useRef<Map>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // Leaflet touches `window`, so it is only loaded in the browser.
    import("leaflet").then((module) => {
      if (cancelled || !box.current) return;
      const L = (module.default ?? module) as typeof Leaflet;
      const map = L.map(box.current, { scrollWheelZoom: false }).setView([NURSERY.lat, NURSERY.lng], 14);
      addTiles(L, map);
      L.marker([NURSERY.lat, NURSERY.lng], { icon: pin(L, "🌿", "Happy Leaf nursery") }).addTo(map).bindTooltip("Happy Leaf nursery");
      state.current = { L, map };
      setReady(true);
    });
    return () => {
      cancelled = true;
      state.current?.map.remove();
      state.current = null;
      setReady(false);
    };
  }, []);

  // Straight line from the rider (or the nursery, before dispatch) to the customer.
  const drawRoute = () => {
    const s = state.current;
    if (!s) return;
    if (!s.customer) {
      s.route?.remove();
      s.route = undefined;
      return;
    }
    const points = [s.rider?.getLatLng() ?? s.L.latLng(NURSERY.lat, NURSERY.lng), s.customer.getLatLng()];
    if (s.route) s.route.setLatLngs(points);
    else s.route = s.L.polyline(points, { color: "#2e7d32", weight: 4, dashArray: "8 8", interactive: false }).addTo(s.map);
  };

  // Customer pin, and framing whenever a pin first appears.
  const hasRider = Boolean(rider);
  const custLat = customer?.lat;
  const custLng = customer?.lng;
  useEffect(() => {
    const s = state.current;
    if (!s) return;
    s.customer?.remove();
    s.customer = undefined;
    if (custLat !== undefined && custLng !== undefined) {
      s.customer = s.L.marker([custLat, custLng], { icon: pin(s.L, "🏠", "Your location") }).addTo(s.map).bindTooltip(approximate ? "Approximate location" : "You");
    }
    const points: Leaflet.LatLngTuple[] = [[NURSERY.lat, NURSERY.lng]];
    if (s.customer) points.push([custLat!, custLng!]);
    if (s.rider) points.push([s.rider.getLatLng().lat, s.rider.getLatLng().lng]);
    drawRoute();
    if (points.length > 1) s.map.fitBounds(points, { padding: [40, 40], maxZoom: 16 });
  }, [ready, custLat, custLng, approximate, hasRider]);

  // Glide the rider marker to each new position.
  const lat = rider?.lat;
  const lng = rider?.lng;
  useEffect(() => {
    const s = state.current;
    if (!s) return;
    if (lat === undefined || lng === undefined) {
      s.rider?.remove();
      s.rider = undefined;
      drawRoute();
      return;
    }
    if (!s.rider) {
      s.rider = s.L.marker([lat, lng], { icon: pin(s.L, "🛵", "Delivery rider"), zIndexOffset: 1000 }).addTo(s.map).bindTooltip("Rider");
      s.map.panTo([lat, lng]);
      drawRoute();
      return;
    }
    const marker = s.rider;
    const from = marker.getLatLng();
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - start) / 1500);
      marker.setLatLng([from.lat + (lat - from.lat) * t, from.lng + (lng - from.lng) * t]);
      drawRoute();
      if (t < 1) frame = requestAnimationFrame(step);
      else if (!s.map.getBounds().contains([lat, lng])) s.map.panTo([lat, lng]);
    });
    return () => cancelAnimationFrame(frame);
  }, [ready, lat, lng]);

  return <div ref={box} aria-label="Delivery map" className="isolate h-80 w-full overflow-hidden rounded-2xl border border-soil/10" />;
}
