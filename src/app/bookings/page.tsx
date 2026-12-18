"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRightIcon, CalendarIcon, CarIcon, CheckIcon, MapPinIcon } from "@/components/icons";
import { fmtRange, money } from "@/lib/format";

type Booking = {
  id: number;
  startDate: string;
  endDate: string;
  totalPrice: number;
  status: string;
  contractSigned: boolean;
  paymentStatus: string;
  prepayPercent: number;
  prepayAmount: number;
  car: { id: number; name: string; city: string; pricePerDay: number };
};

function stepOf(b: Booking) {
  if (b.status === "CANCELLED") return "cancelled";
  if (b.paymentStatus === "PAID") return "pickup info open";
  if (b.contractSigned) return "pay prepay now";
  return "sign contract now";
}

function nextAction(b: Booking) {
  if (b.status === "CANCELLED") return null;
  if (b.paymentStatus === "PAID") return "See pickup details";
  if (b.contractSigned) return `Pay ${money(b.prepayAmount)} prepay`;
  return "Sign contract";
}

function Progress({ b }: { b: Booking }) {
  const steps = [
    { label: "Contract", done: b.contractSigned },
    { label: "Prepay", done: b.paymentStatus === "PAID" },
    { label: "Pickup", done: b.paymentStatus === "PAID" },
  ];
  return (
    <div className="flex items-center gap-1.5">
      {steps.map((s, i) => (
        <div key={s.label} className="flex items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 text-xs font-medium ${s.done ? "text-success" : "text-muted"}`}
          >
            <span
              className={`flex size-4 items-center justify-center rounded-full ${s.done ? "bg-success-soft" : "border border-line"}`}
            >
              {s.done ? <CheckIcon size={10} strokeWidth={3} /> : null}
            </span>
            {s.label}
          </span>
          {i < steps.length - 1 ? <span className="h-px w-4 bg-line" /> : null}
        </div>
      ))}
    </div>
  );
}

export default function BookingsPage() {
  const [list, setList] = useState<Booking[]>([]);
  const [msg, setMsg] = useState("Loading...");

  async function load() {
    const res = await fetch("/api/bookings");
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error ?? "Please log in first.");
      return;
    }
    setList(data.bookings ?? []);
    setMsg(data.bookings?.length ? "" : "No bookings yet. Pick a car and rent.");
  }

  useEffect(() => {
    load();
  }, []);

  async function cancel(id: number) {
    if (!confirm("Cancel this booking? Owner keeps the prepay part.")) return;
    await fetch(`/api/bookings/${id}/cancel`, { method: "POST" });
    load();
  }

  const loading = msg === "Loading...";
  const needsLogin = !loading && msg && list.length === 0 && msg.toLowerCase().includes("log in");

  return (
    <main className="page max-w-4xl">
      <p className="eyebrow">Your trips</p>
      <h1 className="page-title mt-2">My bookings</h1>

      {loading ? (
        <div className="mt-8 grid gap-4">
          {[0, 1].map((i) => (
            <div key={i} className="skeleton h-36" />
          ))}
        </div>
      ) : msg ? (
        <div className="card mt-8 flex flex-col items-center px-6 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-surface-2 text-muted">
            <CalendarIcon size={22} />
          </span>
          <p className="mt-4 font-semibold">{needsLogin ? "Log in to see your bookings" : "No bookings yet"}</p>
          <p className="mt-1 max-w-sm text-sm text-muted">{msg}</p>
          <div className="mt-5 flex gap-2">
            {needsLogin ? <Link href="/login" className="btn btn-primary">Log in</Link> : null}
            <Link href="/cars" className={`btn ${needsLogin ? "btn-secondary" : "btn-primary"}`}>Browse cars</Link>
          </div>
        </div>
      ) : null}

      <div className="mt-8 grid gap-4">
        {list.map((b) => {
          const cancelled = b.status === "CANCELLED";
          const action = nextAction(b);
          return (
            <div key={b.id} className={`card p-5 ${cancelled ? "opacity-70" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-4">
                  <span className="hidden size-12 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-muted sm:flex">
                    <CarIcon size={22} />
                  </span>
                  <div className="min-w-0">
                    <Link href={`/bookings/${b.id}`} className="font-semibold tracking-tight hover:underline">
                      {b.car.name}
                    </Link>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted">
                      <span className="inline-flex items-center gap-1"><CalendarIcon size={14} /> {fmtRange(b.startDate, b.endDate)}</span>
                      <span className="inline-flex items-center gap-1"><MapPinIcon size={14} /> {b.car.city}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {cancelled ? (
                    <span className="badge badge-danger">Cancelled</span>
                  ) : b.paymentStatus === "PAID" ? (
                    <span className="badge badge-success">Prepaid</span>
                  ) : (
                    <span className="badge badge-warn">Action needed</span>
                  )}
                  <span className="text-xs text-muted">#{b.id}</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                  <span><span className="text-muted">Total</span> <strong>{money(b.totalPrice)}</strong></span>
                  <span>
                    <span className="text-muted">Prepay {b.prepayPercent}%</span> <strong>{money(b.prepayAmount)}</strong>
                  </span>
                  {!cancelled ? <Progress b={b} /> : null}
                </div>
                <div className="flex items-center gap-2">
                  {b.status === "CONFIRMED" ? (
                    <button onClick={() => cancel(b.id)} className="btn btn-ghost btn-sm text-muted hover:text-danger">
                      Cancel
                    </button>
                  ) : null}
                  {action ? (
                    <Link
                      href={`/bookings/${b.id}`}
                      title={`Next: ${stepOf(b)}`}
                      className={`btn btn-sm ${b.paymentStatus === "PAID" ? "btn-secondary" : "btn-primary"}`}
                    >
                      {action} <ArrowRightIcon size={14} />
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
