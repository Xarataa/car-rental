"use client";

import { useEffect, useState } from "react";
import AdminHeader from "@/components/AdminHeader";
import { CalendarIcon } from "@/components/icons";
import { fmtRange, money } from "@/lib/format";

type Item = {
  id: number;
  startDate: string;
  endDate: string;
  totalPrice: number;
  status: string;
  contractSigned: boolean;
  paymentStatus: string;
  prepayPercent: number;
  prepayAmount: number;
  car: { id: number; name: string; city: string };
  user: { id: number; name: string; email: string };
};

export default function AdminBookingsPage() {
  const [list, setList] = useState<Item[]>([]);
  const [msg, setMsg] = useState("Loading...");

  useEffect(() => {
    fetch("/api/admin/bookings")
      .then((r) => r.json())
      .then((d) => {
        if (d.list) {
          setList(d.list);
          setMsg(d.list.length ? "" : "No bookings yet.");
        } else {
          setMsg(d.error ?? "Need login.");
        }
      })
      .catch(() => setMsg("Failed."));
  }, []);

  return (
    <main className="page">
      <AdminHeader title="All rents" subtitle="Every booking across all cars." />

      {msg === "Loading..." ? (
        <div className="skeleton mt-8 h-64" />
      ) : msg ? (
        <div className="card mt-8 flex flex-col items-center px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-surface-2 text-muted">
            <CalendarIcon size={22} />
          </span>
          <p className="mt-4 text-sm text-muted">{msg}</p>
        </div>
      ) : (
        <div className="card mt-8 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line text-xs tracking-wide text-muted uppercase">
              <tr>
                <th className="px-5 py-3 font-medium">Car</th>
                <th className="px-5 py-3 font-medium">Renter</th>
                <th className="px-5 py-3 font-medium">Dates</th>
                <th className="px-5 py-3 text-right font-medium">Total</th>
                <th className="px-5 py-3 text-right font-medium">Prepay</th>
                <th className="px-5 py-3 font-medium">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((b) => (
                <tr key={b.id} className="transition hover:bg-surface-2/50">
                  <td className="px-5 py-3.5">
                    <p className="font-medium">{b.car.name}</p>
                    <p className="text-xs text-muted">{b.car.city} · #{b.id}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium">{b.user.name}</p>
                    <p className="text-xs text-muted">{b.user.email}</p>
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">{fmtRange(b.startDate, b.endDate)}</td>
                  <td className="px-5 py-3.5 text-right font-medium">{money(b.totalPrice)}</td>
                  <td className="px-5 py-3.5 text-right">
                    {money(b.prepayAmount)} <span className="text-xs text-muted">({b.prepayPercent}%)</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {b.status === "CANCELLED" ? (
                        <span className="badge badge-danger">Cancelled</span>
                      ) : (
                        <>
                          <span className={`badge ${b.contractSigned ? "badge-success" : "badge-neutral"}`}>
                            {b.contractSigned ? "Signed" : "Not signed"}
                          </span>
                          <span className={`badge ${b.paymentStatus === "PAID" ? "badge-success" : "badge-warn"}`}>
                            {b.paymentStatus === "PAID" ? "Paid" : "Unpaid"}
                          </span>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
