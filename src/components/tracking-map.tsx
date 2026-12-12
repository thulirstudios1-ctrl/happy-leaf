"use client";

import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { BUSINESS } from "@/lib/business";
import { NURSERY, type Point } from "@/lib/geo";

type Props = { customer: Point | null; approximate: boolean; rider: Point | null };
type Map = { L: typeof Leaflet; map: Leaflet.Map; nursery: Leaflet.Marker; customer?: Leaflet.Marker; rider?: Leaflet.Marker; route?: Leaflet.Polyline };

// Pins closer together than one pin's width are fanned out: nursery left, customer up, rider right.
function spread({ map, nursery, customer, rider }: Map) {
  const pins = [
    { marker: nursery, x: -26, y: 0 },
    { marker: customer, x: 0, y: -26 },
    { marker: rider, x: 26, y: 0 },
  ].flatMap(({ marker, x, y }) => (marker ? [{ marker, x, y, at: map.latLngToContainerPoint(marker.getLatLng()) }] : []));
  for (const p of pins) {
    const crowded = pins.some((other) => other !== p && p.at.distanceTo(other.at) < 36);
    const icon = p.marker.getElement();
    if (!icon) continue;
    icon.style.marginLeft = `${-18 + (crowded ? p.x : 0)}px`;
    icon.style.marginTop = `${-18 + (crowded ? p.y : 0)}px`;
  }
}

export const addTiles = (L: typeof Leaflet, map: Leaflet.Map) =>
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
    maxZoom: 19,
    // Tracking pages send no referrer (the URL holds the order number). Tiles get the site's origin only.
    referrerPolicy: "origin",
    attribution: 'Tiles &copy; <a href="https://www.esri.com">Esri</a> and its data providers | Search &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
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
  // When the customer last touched the map, so live updates don't pull it from under their finger.
  const touched = useRef(0);

  useEffect(() => {
    let cancelled = false;
    // Leaflet touches `window`, so it is only loaded in the browser.
    import("leaflet").then((module) => {
      if (cancelled || !box.current) return;
      const L = (module.default ?? module) as typeof Leaflet;
      const map = L.map(box.current, { scrollWheelZoom: false }).setView([NURSERY.lat, NURSERY.lng], 14);
      addTiles(L, map);
      const nursery = L.marker([NURSERY.lat, NURSERY.lng], { icon: pin(L, "🌿", "Happy Leaf nursery") }).addTo(map).bindTooltip(BUSINESS.name);
      const current: Map = { L, map, nursery };
      state.current = current;
      map.on("zoomend moveend", () => spread(current));
      box.current.addEventListener("pointerdown", () => (touched.current = Date.now()));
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
  const redraw = () => {
    const s = state.current;
    if (!s) return;
    spread(s);
    if (!s.customer) {
      s.route?.remove();
      s.route = undefined;
      return;
    }
    const points = [s.rider?.getLatLng() ?? s.L.latLng(NURSERY.lat, NURSERY.lng), s.customer.getLatLng()];
    if (s.route) s.route.setLatLngs(points);
    else s.route = s.L.polyline(points, { color: "#2e7d32", weight: 4, dashArray: "8 8", interactive: false }).addTo(s.map);
  };

  // Customer pin.
  const custLat = customer?.lat;
  const custLng = customer?.lng;
  useEffect(() => {
    const s = state.current;
    if (!s) return;
    s.customer?.remove();
    s.customer = undefined;
    if (custLat !== undefined && custLng !== undefined) {
      s.customer = s.L.marker([custLat, custLng], { icon: pin(s.L, "🏠", "Your location"), zIndexOffset: 500 }).addTo(s.map).bindTooltip(approximate ? "Approximate location" : "You");
    }
    redraw();
  }, [ready, custLat, custLng, approximate]);

  // Glide the rider marker to each new position.
  const lat = rider?.lat;
  const lng = rider?.lng;
  useEffect(() => {
    const s = state.current;
    if (!s) return;
    if (lat === undefined || lng === undefined) {
      s.rider?.remove();
      s.rider = undefined;
      redraw();
      return;
    }
    if (!s.rider) {
      s.rider = s.L.marker([lat, lng], { icon: pin(s.L, "🛵", "Delivery rider"), zIndexOffset: 1000 }).addTo(s.map).bindTooltip("Rider");
      redraw();
      return;
    }
    const marker = s.rider;
    const from = marker.getLatLng();
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - start) / 1500);
      marker.setLatLng([from.lat + (lat - from.lat) * t, from.lng + (lng - from.lng) * t]);
      redraw();
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [ready, lat, lng]);

  // Keep the customer and the rider (the nursery until there is one) in view together.
  const framed = useRef("");
  useEffect(() => {
    const s = state.current;
    if (!s) return;
    const home: Leaflet.LatLngTuple = [custLat ?? NURSERY.lat, custLng ?? NURSERY.lng];
    const other: Leaflet.LatLngTuple = [lat ?? NURSERY.lat, lng ?? NURSERY.lng];
    // A moved customer pin or a new rider always reframes; rider movement waits after a touch.
    const key = `${home}|${lat === undefined}`;
    if (framed.current === key && Date.now() - touched.current < 15_000) return;
    framed.current = key;
    s.map.fitBounds([home, other], { padding: [60, 60], maxZoom: 16 });
  }, [ready, custLat, custLng, lat, lng]);

  return <div ref={box} aria-label="Delivery map" className="isolate h-80 w-full overflow-hidden rounded-2xl border border-soil/10" />;
}
