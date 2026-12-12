import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { categoryHref } from "@/components/category-circles";
import { ProductGrid } from "@/components/product-card";
import { ProductDetail } from "@/components/product-detail";
import { getPlants } from "@/lib/plants";
import Loading from "../loading";

const findPlant = async (id: string) => (await getPlants()).find((p) => p.code === id.toUpperCase());

export async function generateMetadata({ params }: PageProps<"/plants/[id]">): Promise<Metadata> {
  const plant = await findPlant((await params).id);
  return { title: plant?.name ?? "Plant not found" };
}

// URL data is read inside Suspense so navigation can show a placeholder at once.
export default function PlantPage(props: PageProps<"/plants/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <PlantContent {...props} />
    </Suspense>
  );
}

async function PlantContent({ params }: PageProps<"/plants/[id]">) {
  const plant = await findPlant((await params).id);
  if (!plant) notFound();

  const related = (await getPlants())
    .filter((p) => p.category === plant.category && p.code !== plant.code && p.inStock)
    // Closest in price first.
    .sort((a, b) => Math.abs(a.prices.Small - plant.prices.Small) - Math.abs(b.prices.Small - plant.prices.Small))
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-soil/60">
        <Link href="/plants" className="hover:text-leaf">Plants</Link> /{" "}
        <Link href={categoryHref(plant.category)} className="hover:text-leaf">{plant.category}</Link>
      </nav>
      {/* The key resets size and quantity when moving between plants. */}
      <ProductDetail key={plant.code} plant={plant} />
      <section className="mt-12">
        <h2 className="mb-4 text-xl font-bold">Related plants</h2>
        <ProductGrid plants={related} />
      </section>
    </div>
  );
}
