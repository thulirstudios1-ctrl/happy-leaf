import { formatPrice } from "@/lib/shop";
import { SIZES, type Plant, type Size } from "@/lib/types";

type Props = { plant: Plant; value: Size; onChange: (size: Size) => void; showPrices?: boolean };

export function SizePills({ plant, value, onChange, showPrices }: Props) {
  return (
    <div role="group" aria-label={`Size for ${plant.name}`} className="flex flex-wrap gap-1.5">
      {SIZES.map((size) => (
        <button
          key={size}
          type="button"
          aria-pressed={value === size}
          onClick={() => onChange(size)}
          className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium transition ${
            value === size ? "border-leaf bg-leaf text-white" : "border-soil/20 bg-white hover:border-leaf"
          }`}
        >
          {size}
          {showPrices && <span className="ml-1 opacity-80">{formatPrice(plant.prices[size])}</span>}
        </button>
      ))}
    </div>
  );
}
