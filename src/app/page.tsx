import Link from "next/link";
import { AskExpertButton } from "@/components/ask-expert-button";
import { CategoryCircles, categoryHref } from "@/components/category-circles";
import { PlantImage } from "@/components/plant-image";
import { ProductGrid } from "@/components/product-card";
import { HERO_IMAGE } from "@/lib/images";
import { getPlants } from "@/lib/plants";
import { CATEGORIES } from "@/lib/types";

export default async function Home() {
  const plants = await getPlants();
  const sections = CATEGORIES.slice(0, 4).map((category) => ({
    category,
    plants: plants.filter((p) => p.category === category && p.inStock).slice(0, 4),
  }));

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-6">
      <section className="relative overflow-hidden rounded-3xl bg-soil">
        <PlantImage src={HERO_IMAGE} alt="" sizes="(min-width: 1152px) 1120px, 100vw" priority />
        <div className="absolute inset-0 bg-linear-to-r from-soil/90 via-soil/70 to-soil/20" />
        <div className="relative max-w-xl space-y-4 px-6 py-14 text-white sm:px-10 sm:py-24">
          <p className="text-sm font-semibold uppercase tracking-widest text-bronze">Tiruchirappalli</p>
          <h1 className="text-3xl font-extrabold leading-tight sm:text-5xl">Trichy&apos;s trusted plant nursery</h1>
          <p className="text-white/85">Indoor greens, flowering plants, herbs, pots and soil care, delivered to your door.</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/plants" className="rounded-full bg-leaf px-6 py-3 font-semibold hover:bg-leaf/90">
              Shop Plants
            </Link>
            <AskExpertButton />
          </div>
        </div>
      </section>

      <CategoryCircles />

      {sections.map((section) => (
        <section key={section.category}>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="text-2xl font-bold">{section.category}</h2>
            <Link href={categoryHref(section.category)} className="text-sm font-semibold text-leaf hover:underline">
              View all
            </Link>
          </div>
          <ProductGrid plants={section.plants} />
        </section>
      ))}
    </div>
  );
}
