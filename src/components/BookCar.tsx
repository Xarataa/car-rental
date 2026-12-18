"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AlertIcon, ArrowRightIcon, CalendarIcon, CheckIcon, ChevronLeftIcon, ChevronRightIcon } from "./icons";
import { fmtDay, money } from "@/lib/format";

function toStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function parseDay(s: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(s + "T00:00:00");
  return Number.isNaN(d.getTime()) ? null : d;
}

function expandBusy(busy: { startDate: string; endDate: string }[]): Set<string> {
  const set = new Set<string>();
  for (const b of busy) {
    const s = parseDay(b.startDate.slice(0, 10));
    const e = parseDay(b.endDate.slice(0, 10));
    if (!s || !e) continue;
    const cur = new Date(s);
    while (cur <= e) {
      set.add(toStr(cur));
      cur.setDate(cur.getDate() + 1);
    }
  }
  return set;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function MonthGrid({
  year,
  month,
  start,
  end,
  busySet,
  today,
  onPick,
}: {
  year: number;
  month: number;
  start: string;
  end: string;
  busySet: Set<string>;
  today: string;
  onPick: (day: string) => void;
}) {
  const cells = useMemo(() => {
    const first = new Date(year, month, 1);
    // Monday-first grid
    const lead = (first.getDay() + 6) % 7;
    const daysIn = new Date(year, month + 1, 0).getDate();
    const arr: (number | null)[] = [];
    for (let i = 0; i < lead; i++) arr.push(null);
    for (let d = 1; d <= daysIn; d++) arr.push(d);
    return arr;
  }, [year, month]);

  const sD = parseDay(start);
  const eD = parseDay(end);

  return (
    <div>
      <div className="grid grid-cols-7 text-center text-[11px] font-medium tracking-wide text-muted uppercase">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((w) => (
          <span key={w} className="py-1">{w}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-y-1">
        {cells.map((d, i) => {
          if (d === null) return <span key={i} />;
          const str = toStr(new Date(year, month, d));
          const busy = busySet.has(str);
          const disabled = str < today || busy;
          const isStart = str === start;
          const isEnd = str === end;
          const inRange = sD && eD && str > start && str < end;
          // Range band: square edges inside the range, round at the ends
          const band = inRange
            ? "bg-accent-soft"
            : isStart && eD && end !== start
              ? "bg-linear-to-r from-transparent from-50% to-accent-soft to-50%"
              : isEnd && sD && end !== start
                ? "bg-linear-to-r from-accent-soft from-50% to-transparent to-50%"
                : "";
          return (
            <div key={i} className={`flex justify-center ${band}`}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onPick(str)}
                title={busy ? "Already booked" : undefined}
                className={`flex size-9 items-center justify-center rounded-full text-sm transition ${
                  disabled
                    ? `cursor-not-allowed text-muted/40 ${busy ? "line-through decoration-danger/60" : ""}`
                    : isStart || isEnd
                      ? "bg-primary font-semibold text-primary-fg shadow-sm"
                      : inRange
                        ? "font-medium text-accent-strong hover:bg-accent/15"
                        : str === today
                          ? "font-semibold ring-1 ring-line hover:bg-surface-2"
                          : "hover:bg-surface-2"
                }`}
              >
                {d}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function BookCar({
  carId,
  pricePerDay,
  prepayPercent,
}: {
  carId: number;
  pricePerDay: number;
  prepayPercent?: number;
}) {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [busy, setBusy] = useState<{ startDate: string; endDate: string }[]>([]);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [bookedId, setBookedId] = useState<number | null>(null);
  const [openCal, setOpenCal] = useState<"start" | "end" | null>(null);
  const today = useMemo(() => toStr(new Date()), []);

  const now = new Date();
  const [viewY, setViewY] = useState(now.getFullYear());
  const [viewM, setViewM] = useState(now.getMonth());

  const busySet = useMemo(() => expandBusy(busy), [busy]);

  useEffect(() => {
    fetch(`/api/bookings?carId=${carId}`)
      .then((r) => r.json())
      .then((d) => setBusy(d.busy ?? []))
      .catch(() => {});
  }, [carId]);

  // Keep calendar view on the field being picked
  useEffect(() => {
    if (openCal === "start" && start) {
      const d = parseDay(start);
      if (d) {
        setViewY(d.getFullYear());
        setViewM(d.getMonth());
      }
    }
    if (openCal === "end" && end) {
      const d = parseDay(end);
      if (d) {
        setViewY(d.getFullYear());
        setViewM(d.getMonth());
      }
    }
  }, [openCal, start, end]);

  function moveMonth(dir: 1 | -1) {
    const d = new Date(viewY, viewM + dir, 1);
    setViewY(d.getFullYear());
    setViewM(d.getMonth());
  }

  function pick(day: string) {
    if (openCal === "start") {
      setStart(day);
      if (end && day > end) setEnd("");
      setOpenCal("end");
    } else if (openCal === "end") {
      if (start && day < start) {
        setError("End day must be after start day.");
        return;
      }
      setEnd(day);
      setError("");
      setOpenCal(null);
    }
  }

  const days =
    start && end
      ? Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60 * 24))
      : 0;
  const total = days > 0 ? Math.round(days * pricePerDay * 100) / 100 : 0;

  async function rent() {
    setError("");
    setMsg("");
    if (!start || !end) {
      setError("Pick start and end days from the calendar.");
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ carId, startDate: start, endDate: end }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Rent failed.");
        return;
      }
      setMsg(`Booked! Now sign the contract, then pay ${data.booking.prepayPercent}% prepay.`);
      setBookedId(data.booking.id);
      fetch(`/api/bookings?carId=${carId}`)
        .then((r) => r.json())
        .then((d) => setBusy(d.busy ?? []))
        .catch(() => {});
    } catch {
      setError("Rent failed. Try again.");
    } finally {
      setSending(false);
    }
  }

  const field = (which: "start" | "end", value: string, label: string) => (
    <button
      type="button"
      onClick={() => setOpenCal(openCal === which ? null : which)}
      className={`flex flex-col items-start px-4 py-3 text-left transition ${
        openCal === which ? "bg-accent-soft/70" : "hover:bg-surface-2"
      }`}
    >
      <span className="text-[11px] font-semibold tracking-wide text-muted uppercase">{label}</span>
      <span className={`mt-0.5 text-sm ${value ? "font-semibold" : "text-muted"}`}>
        {value ? fmtDay(value) : "Add date"}
      </span>
    </button>
  );

  return (
    <div className="card p-5 shadow-lift">
      <div className="flex items-baseline justify-between">
        <p>
          <span className="text-2xl font-semibold tracking-tight">{money(pricePerDay)}</span>
          <span className="text-muted"> / day</span>
        </p>
        {prepayPercent ? <span className="badge badge-accent">{prepayPercent}% prepay</span> : null}
      </div>

      <div className="mt-4 grid grid-cols-2 divide-x divide-line overflow-hidden rounded-xl border border-line">
        {field("start", start, "Pick-up")}
        {field("end", end, "Return")}
      </div>

      {openCal ? (
        <div className="mt-3 rounded-xl border border-line p-3">
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => moveMonth(-1)} className="btn btn-ghost size-8 p-0" aria-label="Previous month">
              <ChevronLeftIcon size={16} />
            </button>
            <p className="text-sm font-semibold">{MONTHS[viewM]} {viewY}</p>
            <button type="button" onClick={() => moveMonth(1)} className="btn btn-ghost size-8 p-0" aria-label="Next month">
              <ChevronRightIcon size={16} />
            </button>
          </div>
          <p className="mt-1 mb-2 text-center text-xs text-muted">
            Choose your <strong className="text-fg">{openCal === "start" ? "pick-up" : "return"}</strong> day
          </p>
          <MonthGrid
            year={viewY}
            month={viewM}
            start={start}
            end={end}
            busySet={busySet}
            today={today}
            onPick={pick}
          />
          <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-xs">
            <button
              type="button"
              onClick={() => {
                setStart("");
                setEnd("");
                setOpenCal("start");
              }}
              className="font-medium text-muted underline-offset-4 hover:text-fg hover:underline"
            >
              Clear dates
            </button>
            <button type="button" onClick={() => setOpenCal(null)} className="btn btn-secondary btn-sm">
              Done
            </button>
          </div>
        </div>
      ) : null}

      {days > 0 ? (
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between text-muted">
            <dt>{money(pricePerDay)} × {days} {days === 1 ? "day" : "days"}</dt>
            <dd>{money(total)}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-2 font-semibold">
            <dt>Total</dt>
            <dd>{money(total)}</dd>
          </div>
        </dl>
      ) : null}

      {busy.length > 0 ? (
        <div className="mt-4">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <CalendarIcon size={13} /> Already booked
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {busy.map((b, i) => (
              <span key={i} className="badge badge-neutral">
                {fmtDay(b.startDate, false)} – {fmtDay(b.endDate, false)}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="notice notice-error mt-4">
          <AlertIcon size={16} className="mt-0.5 shrink-0" />
          <p>
            {error}{" "}
            {error.includes("Gmail") ? <Link href="/verify-email" className="font-semibold underline underline-offset-2">Check Gmail</Link> : null}
            {error.includes("licence") ? <Link href="/verify" className="font-semibold underline underline-offset-2">Verify licence</Link> : null}
            {error.includes("log in") ? <Link href="/login" className="font-semibold underline underline-offset-2">Log in</Link> : null}
          </p>
        </div>
      ) : null}

      {msg ? (
        <div className="notice notice-success mt-4">
          <CheckIcon size={16} className="mt-0.5 shrink-0" />
          <div>
            <p>{msg}</p>
            {bookedId ? (
              <Link href={`/bookings/${bookedId}`} className="mt-1 inline-flex items-center gap-1 font-semibold underline underline-offset-2">
                Go to contract <ArrowRightIcon size={14} />
              </Link>
            ) : (
              <Link href="/bookings" className="mt-1 inline-block font-semibold underline underline-offset-2">My bookings</Link>
            )}
          </div>
        </div>
      ) : null}

      <button onClick={rent} disabled={sending} className="btn btn-accent btn-lg mt-4 w-full">
        {sending ? "Booking…" : "Rent this car"}
      </button>
      <p className="mt-3 text-center text-xs text-muted">Only Gmail-checked, licence-verified users can rent.</p>
    </div>
  );
}
