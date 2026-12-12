"use client";

import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { TRICHY_DEFAULT_PIN, type Point } from "@/lib/geo";
import { addTiles, pin } from "./tracking-map";

type Props = { value: Point | null; onPick: (point: Point) => void };

/** Map with a draggable delivery pin. It sits on central Trichy until the customer pins a spot. */
export function LocationPicker({ value, onPick }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const state = useRef<{ map: Leaflet.Map; marker: Leaflet.Marker }>(null);
  const pick = useRef(onPick);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);

  useEffect(() => {
    let cancelled = false;
    // Leaflet touches `window`, so it is only loaded in the browser.
    import("leaflet").then((module) => {
      if (cancelled || !box.current) return;
      const L = (module.default ?? module) as typeof Leaflet;
      const start: Leaflet.LatLngTuple = [TRICHY_DEFAULT_PIN.lat, TRICHY_DEFAULT_PIN.lng];
      const map = L.map(box.current, { scrollWheelZoom: false }).setView(start, 13);
      addTiles(L, map);
      const marker = L.marker(start, { icon: pin(L, "🏠", "Delivery pin"), draggable: true }).addTo(map);
      const choose = ({ lat, lng }: Leaflet.LatLng) => pick.current({ lat, lng });
      marker.on("dragend", () => choose(marker.getLatLng()));
      map.on("click", (e) => choose(e.latlng));
      state.current = { map, marker };
      setReady(true);
    });
    return () => {
      cancelled = true;
      state.current?.map.remove();
      state.current = null;
      setReady(false);
    };
  }, []);

  const lat = value?.lat;
  const lng = value?.lng;
  useEffect(() => {
    const s = state.current;
    if (!s || lat === undefined || lng === undefined) return;
    s.marker.setLatLng([lat, lng]);
    // Zoom in on the first pin, but never zoom the customer back out.
    s.map.setView([lat, lng], Math.max(s.map.getZoom(), 16));
  }, [ready, lat, lng]);

  return <div ref={box} aria-label="Pick your delivery location" className="isolate h-64 w-full overflow-hidden rounded-xl border border-soil/10" />;
}
