"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { CONTRACT_TEXT } from "@/lib/contract";
import {
  AlertIcon,
  CalendarIcon,
  CheckIcon,
  ChevronLeftIcon,
  CreditCardIcon,
  FileTextIcon,
  LockIcon,
  MapPinIcon,
  PhoneIcon,
} from "@/components/icons";
import { fmtRange, money } from "@/lib/format";

type Detail = {
  booking: {
    id: number;
    startDate: string;
    endDate: string;
    totalPrice: number;
    status: string;
    contractSigned: boolean;
    contractName: string;
    paymentStatus: string;
    prepayPercent: number;
    prepayAmount: number;
    restAmount: number;
  };
  car: { id: number; name: string; city: string; pricePerDay: number };
  pickup: { location: string; ownerPhone: string } | null;
};

type StepState = "done" | "current" | "locked";

function Step({
  n,
  title,
  icon,
  state,
  last,
  children,
}: {
  n: number;
  title: string;
  icon: ReactNode;
  state: StepState;
  last?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="relative flex gap-4">
      {!last ? <span className="absolute top-11 bottom-0 left-[19px] w-px bg-line" aria-hidden /> : null}
      <span
        className={`relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
          state === "done"
            ? "bg-success text-white dark:text-[#0f0d0c]"
            : state === "current"
              ? "bg-primary text-primary-fg ring-4 ring-accent/20"
              : "border border-line bg-surface text-muted"
        }`}
      >
        {state === "done" ? <CheckIcon size={18} strokeWidth={2.5} /> : n}
      </span>
      <div className={`min-w-0 flex-1 ${last ? "" : "pb-8"}`}>
        <div className={`card p-5 ${state === "locked" ? "opacity-70" : ""} ${state === "current" ? "shadow-lift" : ""}`}>
          <p className="flex items-center gap-2 font-semibold">
            <span className="text-muted">{icon}</span>
            {title}
            {state === "done" ? <span className="badge badge-success ml-auto">Done</span> : null}
            {state === "locked" ? <LockIcon size={15} className="ml-auto text-muted" /> : null}
          </p>
          <div className="mt-3">{children}</div>
        </div>
      </div>
    </div>
  );
}

export default function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [data, setData] = useState<Detail | null>(null);
  const [msg, setMsg] = useState("Loading...");
  const [name, setName] = useState("");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);

  async function load() {
    const res = await fetch(`/api/bookings/${id}`);
    const d = await res.json();
    if (!res.ok) {
      setMsg(d.error ?? "No booking.");
      return;
    }
    setData(d);
    setMsg("");
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function sign() {
    setError("");
    setWorking(true);
    try {
      const res = await fetch(`/api/bookings/${id}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, agree }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Sign failed.");
        return;
      }
      load();
    } finally {
      setWorking(false);
    }
  }

  async function pay() {
    setError("");
    setWorking(true);
    try {
      const res = await fetch(`/api/bookings/${id}/pay`, { method: "POST" });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Pay failed.");
        return;
      }
      load();
    } finally {
      setWorking(false);
    }
  }

  if (msg === "Loading...") {
    return (
      <main className="page-narrow max-w-2xl">
        <div className="skeleton h-8 w-48" />
        <div className="skeleton mt-6 h-32" />
        <div className="skeleton mt-6 h-56" />
      </main>
    );
  }
  if (msg) {
    return (
      <main className="page-narrow">
        <div className="card flex flex-col items-center px-6 py-14 text-center">
          <p className="font-semibold">{msg}</p>
          <Link href="/bookings" className="btn btn-secondary mt-5">My bookings</Link>
        </div>
      </main>
    );
  }
  if (!data) return null;

  const b = data.booking;
  const paid = b.paymentStatus === "PAID";
  const cancelled = b.status === "CANCELLED";

  return (
    <main className="page-narrow max-w-2xl">
      <Link href="/bookings" className="inline-flex items-center gap-1 text-sm font-medium text-muted transition hover:text-fg">
        <ChevronLeftIcon size={16} /> My bookings
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">{data.car.name}</h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            <span className="inline-flex items-center gap-1"><CalendarIcon size={14} /> {fmtRange(b.startDate, b.endDate)}</span>
            <span className="inline-flex items-center gap-1"><MapPinIcon size={14} /> {data.car.city}</span>
          </p>
        </div>
        <span className="text-xs text-muted">Booking #{b.id}</span>
      </div>

      {cancelled ? (
        <p className="notice notice-error mt-5">
          <AlertIcon size={16} className="mt-0.5 shrink-0" /> This booking was cancelled.
        </p>
      ) : null}

      <dl className="card mt-6 grid grid-cols-3 divide-x divide-line text-sm">
        <div className="p-4">
          <dt className="text-muted">Total</dt>
          <dd className="mt-0.5 text-lg font-semibold">{money(b.totalPrice)}</dd>
        </div>
        <div className="p-4">
          <dt className="text-muted">Online now ({b.prepayPercent}%)</dt>
          <dd className="mt-0.5 text-lg font-semibold text-accent-strong">{money(b.prepayAmount)}</dd>
        </div>
        <div className="p-4">
          <dt className="text-muted">To owner</dt>
          <dd className="mt-0.5 text-lg font-semibold">{money(b.restAmount)}</dd>
        </div>
      </dl>

      <div className="mt-8">
        <Step
          n={1}
          title="Sign the contract"
          icon={<FileTextIcon size={17} />}
          state={b.contractSigned ? "done" : "current"}
        >
          <pre className="max-h-56 overflow-auto rounded-xl bg-surface-2 p-4 font-sans text-[13px] leading-relaxed whitespace-pre-wrap text-muted">
            {CONTRACT_TEXT}
          </pre>
          {!b.contractSigned ? (
            <div className="mt-4">
              <label className="label" htmlFor="sig">Signature</label>
              <input
                id="sig"
                className="input font-medium italic"
                placeholder="Type your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                  className="mt-0.5 size-4 accent-[var(--accent)]"
                />
                I agree. If I damage the car, I pay for the repair myself.
              </label>
              <button onClick={sign} disabled={working} className="btn btn-primary mt-4">
                Sign contract
              </button>
            </div>
          ) : (
            <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-success">
              <CheckIcon size={15} /> Signed by <strong>{b.contractName}</strong>
            </p>
          )}
        </Step>

        <Step
          n={2}
          title="Pay the prepay"
          icon={<CreditCardIcon size={17} />}
          state={paid ? "done" : b.contractSigned ? "current" : "locked"}
        >
          {!b.contractSigned ? (
            <p className="text-sm text-muted">Sign the contract first.</p>
          ) : paid ? (
            <p className="text-sm text-muted">
              Prepay of <strong className="text-fg">{money(b.prepayAmount)}</strong> paid (demo). The remaining{" "}
              <strong className="text-fg">{money(b.restAmount)}</strong> goes to the owner in person.
            </p>
          ) : (
            <div>
              <p className="text-sm text-muted">
                Pay only <strong className="text-fg">{money(b.prepayAmount)}</strong> online now. The rest is paid to the owner later.
              </p>
              <button onClick={pay} disabled={working} className="btn btn-accent mt-4">
                <CreditCardIcon size={16} /> Pay {money(b.prepayAmount)} now
              </button>
              <p className="mt-2 text-xs text-muted">Demo payment — no real money is charged.</p>
            </div>
          )}
        </Step>

        <Step
          n={3}
          title="Pickup place and owner"
          icon={<MapPinIcon size={17} />}
          state={data.pickup ? "done" : "locked"}
          last
        >
          {data.pickup ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-surface-2 p-4">
                <p className="flex items-center gap-1.5 text-xs text-muted"><MapPinIcon size={13} /> Exact place</p>
                <p className="mt-1 font-semibold">{data.pickup.location || "Ask the owner"}</p>
              </div>
              <a
                href={`tel:${data.pickup.ownerPhone}`}
                className="rounded-xl bg-surface-2 p-4 transition hover:bg-accent-soft"
              >
                <p className="flex items-center gap-1.5 text-xs text-muted"><PhoneIcon size={13} /> Owner number</p>
                <p className="mt-1 font-semibold">{data.pickup.ownerPhone || "Ask"}</p>
              </a>
              <p className="text-xs text-muted sm:col-span-2">Call the owner before you go.</p>
            </div>
          ) : (
            <p className="text-sm text-muted">
              Unlocks after the prepay is paid. For now only the city is shown: <strong className="text-fg">{data.car.city}</strong>.
            </p>
          )}
        </Step>
      </div>

      {error ? (
        <p className="notice notice-error mt-6">
          <AlertIcon size={16} className="mt-0.5 shrink-0" /> {error}
        </p>
      ) : null}
    </main>
  );
}
