import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/lib/db";
import SearchBar from "@/components/SearchBar";
import CarCard from "@/components/CarCard";
import { SearchIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

type SP = { q?: string; city?: string; minPrice?: string; maxPrice?: string };

export default async function CarsPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const city = (sp.city ?? "").trim();
  const minPrice = Number(sp.minPrice ?? "");
  const maxPrice = Number(sp.maxPrice ?? "");

  const priceFilter: { gte?: number; lte?: number } = {};
  if (sp.minPrice !== undefined && sp.minPrice !== "" && !Number.isNaN(minPrice)) priceFilter.gte = minPrice;
  if (sp.maxPrice !== undefined && sp.maxPrice !== "" && !Number.isNaN(maxPrice)) priceFilter.lte = maxPrice;

  const where = {
    ...(q
      ? { OR: [{ name: { contains: q } }, { brand: { contains: q } }, { carType: { contains: q } }] }
      : {}),
    ...(city ? { city: { contains: city } } : {}),
    ...(Object.keys(priceFilter).length > 0 ? { pricePerDay: priceFilter } : {}),
  };

  const cars = await db.car.findMany({
    where,
    select: {
      id: true,
      name: true,
      brand: true,
      carType: true,
      city: true,
      pricePerDay: true,
      seats: true,
      imageUrl: true,
      description: true,
      available: true,
      prepayPercent: true,
    },
    orderBy: { createdAt: "desc" },
  }).catch(() => []);
  const cityRows = await db.car.findMany({ select: { city: true }, distinct: ["city"] }).catch(() => []);
  const cities = cityRows.map((c) => c.city);

  const hasFilter = q || city || sp.minPrice || sp.maxPrice;

  return (
    <main className="page">
      <p className="eyebrow">Browse</p>
      <h1 className="page-title mt-2">Cars for rent</h1>
      <p className="page-sub">Anyone can look around. To rent, confirm your Gmail and verify your licence.</p>

      <Suspense>
        <SearchBar cities={cities} />
      </Suspense>

      <p className="mt-8 text-sm text-muted">
        <span className="font-semibold text-fg">{cars.length}</span> {cars.length === 1 ? "car" : "cars"}
        {hasFilter ? " match your filters" : " available to browse"}
      </p>

      {cars.length === 0 ? (
        <div className="card mt-4 flex flex-col items-center px-6 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-surface-2 text-muted">
            <SearchIcon size={22} />
          </span>
          <p className="mt-4 font-semibold">No cars found</p>
          <p className="mt-1 text-sm text-muted">Try other words, another city or a wider price range.</p>
          {hasFilter ? (
            <Link href="/cars" className="btn btn-secondary mt-5">Show all cars</Link>
          ) : null}
        </div>
      ) : (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cars.map((c) => (
            <CarCard key={c.id} car={c} />
          ))}
        </div>
      )}
    </main>
  );
}
