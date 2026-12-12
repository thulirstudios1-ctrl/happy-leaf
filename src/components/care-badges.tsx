import { Droplets, PawPrint, Sun } from "lucide-react";
import type { Plant } from "@/lib/types";

export function CareBadges({ plant }: { plant: Plant }) {
  // Pots, soil and tools have no light or water needs.
  if (plant.sunlight === "N/A" && plant.watering === "N/A") return null;
  const badge = "flex items-center gap-1 rounded-md bg-offwhite px-1.5 py-0.5 text-[11px] text-soil/80";

  return (
    <ul className="flex flex-wrap gap-1">
      <li className={badge} title="Sunlight">
        <Sun className="size-3 text-bronze" aria-label="Sunlight" /> {plant.sunlight}
      </li>
      <li className={badge} title="Watering">
        <Droplets className="size-3 text-sky-600" aria-label="Watering" /> {plant.watering}
      </li>
      <li className={badge}>
        <PawPrint className={`size-3 ${plant.petFriendly ? "text-leaf" : "text-soil/40"}`} aria-hidden />
        {plant.petFriendly ? "Pet friendly" : "Not pet safe"}
      </li>
    </ul>
  );
}
