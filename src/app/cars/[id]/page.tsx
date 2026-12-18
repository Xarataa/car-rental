import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import BookCar from "@/components/BookCar";
import CarCard from "@/components/CarCard";
import {
  CarIcon,
  ChevronLeftIcon,
  CreditCardIcon,
  InfoIcon,
  LockIcon,
  MapPinIcon,
  TagIcon,
  UsersIcon,
} from "@/components/icons";
import { money } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function CarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const car = await db.car.findUnique({
    where: { id: Number(id) },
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
  }).catch(() => null);
  if (!car) notFound();

  const similar = await db.car
    .findMany({
      where: {
        id: { not: car.id },
        OR: [{ city: car.city }, { carType: car.carType }],
      },
      select: {
        id: true,
        name: true,
        city: true,
        pricePerDay: true,
        imageUrl: true,
      },
      take: 4,
      orderBy: { createdAt: "desc" },
    })
    .catch(() => []);

  const weekPrice = Math.round(car.pricePerDay * 7 * 0.9);

  const specs = [
    { icon: TagIcon, label: "Brand", value: car.brand || "—" },
    { icon: CarIcon, label: "Type", value: car.carType || "—" },
    { icon: UsersIcon, label: "Seats", value: String(car.seats) },
    { icon: MapPinIcon, label: "City", value: car.city },
  ];

  return (
    <main className="page">
      <Link href="/cars" className="inline-flex items-center gap-1 text-sm font-medium text-muted transition hover:text-fg">
        <ChevronLeftIcon size={16} /> All cars
      </Link>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {car.available ? (
              <span className="badge badge-success"><span className="size-1.5 rounded-full bg-current" /> Free now</span>
            ) : (
              <span className="badge badge-danger"><span className="size-1.5 rounded-full bg-current" /> Busy now</span>
            )}
            {car.carType ? <span className="badge badge-neutral">{car.carType}</span> : null}
          </div>
          <h1 className="page-title mt-3">{car.name}</h1>
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-muted">
            <MapPinIcon size={16} /> {car.city}
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          <div className="relative aspect-[16/10] overflow-hidden rounded-3xl border border-line bg-surface-2">
            {car.imageUrl ? (
              <Image
                src={car.imageUrl}
                alt={car.name}
                fill
                preload
                sizes="(min-width: 1024px) 720px, 100vw"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-muted/60">
                <CarIcon size={64} strokeWidth={1.1} />
                <span className="text-sm">No photo yet</span>
              </div>
            )}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {specs.map((s) => (
              <div key={s.label} className="card p-4">
                <s.icon size={18} className="text-muted" />
                <p className="mt-3 text-xs text-muted">{s.label}</p>
                <p className="mt-0.5 truncate font-semibold">{s.value}</p>
              </div>
            ))}
          </div>

          <section className="mt-8">
            <h2 className="text-lg font-semibold tracking-tight">About this car</h2>
            <p className="mt-2 leading-relaxed text-muted">{car.description || "The owner hasn’t added a description yet."}</p>
          </section>

          <section className="card mt-8 overflow-hidden">
            <p className="card-head"><CreditCardIcon size={18} /> Price and payment</p>
            <dl className="grid grid-cols-1 divide-y divide-line text-sm sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="px-5 py-4">
                <dt className="text-muted">Per day</dt>
                <dd className="mt-0.5 text-lg font-semibold">{money(car.pricePerDay)}</dd>
              </div>
              <div className="px-5 py-4">
                <dt className="text-muted">Per week <span className="badge badge-accent ml-1">−10%</span></dt>
                <dd className="mt-0.5 text-lg font-semibold">{money(weekPrice)}</dd>
              </div>
              <div className="px-5 py-4">
                <dt className="text-muted">Prepay online</dt>
                <dd className="mt-0.5 text-lg font-semibold">{car.prepayPercent}%</dd>
              </div>
            </dl>
            <p className="flex items-start gap-2 border-t border-line bg-surface-2/60 px-5 py-3.5 text-[13px] text-muted">
              <LockIcon size={15} className="mt-0.5 shrink-0" />
              You pay only {car.prepayPercent}% online now. The rest goes to the owner in person. The exact pickup place and
              the owner’s number unlock after prepay.
            </p>
          </section>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <BookCar carId={car.id} pricePerDay={car.pricePerDay} prepayPercent={car.prepayPercent} />

          <div className="card p-5 text-sm">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-surface-2 font-semibold">CR</span>
              <div>
                <p className="font-semibold">Car Rental Company</p>
                <p className="text-muted">Owner · {car.city}</p>
              </div>
            </div>
            <p className="notice notice-warn mt-4 text-[13px]">
              <InfoIcon size={16} className="mt-0.5 shrink-0" />
              Check the car before you pay and take photos at pickup.
            </p>
          </div>
        </aside>
      </div>

      {similar.length > 0 ? (
        <section className="mt-16 border-t border-line pt-10">
          <h2 className="text-xl font-semibold tracking-tight">You might also like</h2>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {similar.map((s) => (
              <CarCard key={s.id} car={s} compact />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
