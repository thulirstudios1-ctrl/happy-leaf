import Image from "next/image";
import { isOptimizable } from "@/lib/images";

type Props = { src: string; alt: string; sizes: string; priority?: boolean; className?: string };

/** Fills its (relative, sized) parent. */
export function PlantImage({ src, alt, sizes, priority, className = "" }: Props) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      preload={priority}
      unoptimized={!isOptimizable(src)}
      className={`object-cover ${className}`}
    />
  );
}
