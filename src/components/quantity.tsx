import { Minus, Plus } from "lucide-react";

type Props = { value: number; min?: number; max: number; label: string; onChange: (value: number) => void };

export function Quantity({ value, min = 0, max, label, onChange }: Props) {
  const button = "cursor-pointer p-2 disabled:cursor-not-allowed disabled:opacity-30";

  return (
    <div role="group" aria-label={`Quantity of ${label}`} className="inline-flex items-center rounded-full border border-soil/20 bg-white">
      <button type="button" aria-label="Decrease quantity" disabled={value <= min} onClick={() => onChange(value - 1)} className={button}>
        <Minus className="size-3.5" aria-hidden />
      </button>
      <span className="min-w-6 text-center text-sm font-semibold" aria-live="polite">{value}</span>
      <button type="button" aria-label="Increase quantity" disabled={value >= max} onClick={() => onChange(value + 1)} className={button}>
        <Plus className="size-3.5" aria-hidden />
      </button>
    </div>
  );
}
