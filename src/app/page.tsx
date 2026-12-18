import Link from "next/link";
import { db } from "@/lib/db";
import CarCard from "@/components/CarCard";
import {
  ArrowRightIcon,
  CreditCardIcon,
  MailIcon,
  MapPinIcon,
  SearchIcon,
  ShieldCheckIcon,
  CalendarIcon,
  LockIcon,
} from "@/components/icons";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    icon: MailIcon,
    title: "Create your account",
    text: "Sign up in a minute and confirm your Gmail with a 6-digit code.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Verify your licence",
    text: "Upload your licence and take a quick live selfie. We match the faces.",
  },
  {
    icon: CalendarIcon,
    title: "Pick dates and go",
    text: "Choose your days, sign the contract and prepay a small part online.",
  },
];

export default async function Home() {
  const cars = await db.car
    .findMany({
      select: {
        id: true,
        name: true,
        brand: true,
        carType: true,
        city: true,
        pricePerDay: true,
        seats: true,
        imageUrl: true,
        available: true,
      },
      orderBy: { createdAt: "desc" },
      take: 3,
    })
    .catch(() => []);
  const cityRows = await db.car.findMany({ select: { city: true }, distinct: ["city"] }).catch(() => []);
  const cities = cityRows.map((c) => c.city);

  return (
    <main>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_85%_0%,var(--accent-soft),transparent_70%)]"
        />
        <div className="relative mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 sm:pt-20 sm:pb-24">
          <span className="badge badge-accent">
            <ShieldCheckIcon size={14} /> Verified renters only
          </span>
          <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
            The right car, <span className="text-accent">right in your city.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted text-pretty">
            Browse local cars, pick your dates on a calendar and pay only 10–20% online.
            The rest goes to the owner at pickup.
          </p>

          <form
            action="/cars"
            method="get"
            className="card mt-9 grid max-w-3xl gap-2 p-2 shadow-lift sm:grid-cols-[1.4fr_1fr_auto]"
          >
            <label className="flex items-center gap-2.5 rounded-xl px-3 py-2 transition focus-within:bg-surface-2">
              <SearchIcon size={18} className="shrink-0 text-muted" />
              <span className="sr-only">Car, brand or type</span>
              <input
                name="q"
                placeholder="Car, brand or type"
                className="w-full bg-transparent py-1 text-[15px] outline-none placeholder:text-muted/80"
              />
            </label>
            <label className="flex items-center gap-2.5 rounded-xl px-3 py-2 transition focus-within:bg-surface-2 sm:border-l sm:border-line sm:rounded-l-none">
              <MapPinIcon size={18} className="shrink-0 text-muted" />
              <span className="sr-only">City</span>
              <select name="city" defaultValue="" className="w-full bg-transparent py-1 text-[15px] outline-none">
                <option value="">Any city</option>
                {cities.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <button type="submit" className="btn btn-primary btn-lg">
              Find cars <ArrowRightIcon size={16} />
            </button>
          </form>

          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
            <span className="inline-flex items-center gap-2"><CreditCardIcon size={16} /> Small online prepay</span>
            <span className="inline-flex items-center gap-2"><LockIcon size={16} /> Pickup details after prepay</span>
            <span className="inline-flex items-center gap-2"><ShieldCheckIcon size={16} /> Face-checked licences</span>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <p className="eyebrow">How it works</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Three steps to the driver’s seat</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <div key={s.title} className="card p-6">
              <div className="flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent-strong">
                  <s.icon size={20} />
                </span>
                <span className="text-sm font-semibold text-muted/60">0{i + 1}</span>
              </div>
              <p className="mt-5 font-semibold">{s.title}</p>
              <p className="mt-1.5 text-sm text-muted">{s.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/register" className="btn btn-primary">Create account</Link>
          <Link href="/verify" className="btn btn-secondary">Verify my licence</Link>
        </div>
      </section>

      {/* Latest cars */}
      {cars.length > 0 ? (
        <section className="border-t border-line bg-surface/50">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Fresh on the lot</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Recently added cars</h2>
              </div>
              <Link href="/cars" className="btn btn-secondary">
                See all cars <ArrowRightIcon size={16} />
              </Link>
            </div>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {cars.map((c) => (
                <CarCard key={c.id} car={c} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </main>
  );
}
