import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CategoryCircles } from "@/components/category-circles";
import { PagedGrid } from "@/components/paged-grid";
import { getPlants } from "@/lib/plants";
import { searchPlants } from "@/lib/search";
import Loading from "./loading";

export const metadata: Metadata = { title: "Shop Plants" };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim();

// URL data is read inside Suspense so navigation can show a placeholder at once.
export default function PlantsPage(props: PageProps<"/plants">) {
  return (
    <Suspense fallback={<Loading />}>
      <PlantsContent {...props} />
    </Suspense>
  );
}

async function PlantsContent({ searchParams }: PageProps<"/plants">) {
  const params = await searchParams;
  const category = first(params.category);
  const query = first(params.q);

  let plants = await getPlants();
  if (query) plants = searchPlants(plants, query);
  if (category) plants = plants.filter((p) => p.category === category);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <CategoryCircles active={category} />
      <div className="flex flex-wrap items-baseline gap-3">
        <h1 className="text-2xl font-bold">{query ? `Results for “${query}”` : (category ?? "All Plants")}</h1>
        <p className="text-sm text-soil/60">{plants.length} items</p>
        {(query || category) && (
          <Link href="/plants" className="text-sm font-semibold text-leaf hover:underline">Clear</Link>
        )}
      </div>
      {plants.length ? (
        // A new key resets "Show more" when the filter changes.
        <PagedGrid key={`${category}|${query}`} plants={plants} />
      ) : (
        <p className="py-12 text-center text-soil/60">No plants match. Try another name or category.</p>
      )}
    </div>
  );
}
