import Image from "next/image";
import Link from "next/link";
import { CarIcon, MapPinIcon, UsersIcon } from "./icons";
import { money } from "@/lib/format";

type Car = {
  id: number;
  name: string;
  city: string;
  pricePerDay: number;
  imageUrl: string;
  carType?: string;
  brand?: string;
  seats?: number;
  available?: boolean;
};

export default function CarCard({ car, compact = false }: { car: Car; compact?: boolean }) {
  return (
    <Link
      href={`/cars/${car.id}`}
      className="group card flex flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-lift focus-visible:ring-4 focus-visible:ring-accent/25 focus-visible:outline-none"
    >
      <div className={`relative overflow-hidden bg-surface-2 ${compact ? "aspect-[16/10]" : "aspect-[4/3]"}`}>
        {car.imageUrl ? (
          <Image
            src={car.imageUrl}
            alt={car.name}
            fill
            sizes={compact ? "(min-width: 640px) 25vw, 50vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
            className="object-cover transition duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted/60">
            <CarIcon size={compact ? 36 : 48} strokeWidth={1.2} />
          </div>
        )}
        {car.available === false ? (
          <span className="badge absolute top-3 left-3 bg-surface/90 text-danger backdrop-blur">Busy now</span>
        ) : car.carType && !compact ? (
          <span className="badge absolute top-3 left-3 bg-surface/90 text-fg backdrop-blur">{car.carType}</span>
        ) : null}
      </div>
      <div className={compact ? "p-3" : "flex flex-1 flex-col p-4"}>
        <div className="flex items-start justify-between gap-3">
          <p className={`font-semibold tracking-tight ${compact ? "text-sm" : "text-base"} line-clamp-1`}>{car.name}</p>
          {!compact ? (
            <p className="shrink-0 text-right">
              <span className="text-lg font-semibold">{money(car.pricePerDay)}</span>
              <span className="text-xs text-muted"> /day</span>
            </p>
          ) : null}
        </div>
        <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-muted ${compact ? "mt-0.5 text-xs" : "mt-1.5 text-[13px]"}`}>
          <span className="inline-flex items-center gap-1">
            <MapPinIcon size={14} />
            {car.city}
          </span>
          {compact ? (
            <span className="font-medium text-fg">{money(car.pricePerDay)}/day</span>
          ) : car.seats ? (
            <span className="inline-flex items-center gap-1">
              <UsersIcon size={14} />
              {car.seats} seats
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
