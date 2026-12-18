"use client";

import { useEffect, useState } from "react";
import AdminHeader from "@/components/AdminHeader";
import { CarIcon, LockIcon, MapPinIcon, UploadIcon } from "@/components/icons";
import { money } from "@/lib/format";

type Car = {
  id: number;
  name: string;
  brand: string;
  carType: string;
  city: string;
  pricePerDay: number;
  seats: number;
  imageUrl: string;
  description: string;
  available: boolean;
  prepayPercent: number;
};

const empty = { name: "", brand: "", carType: "", city: "", pricePerDay: "", seats: "4", description: "", available: "true", prepayPercent: "10", pickupLocation: "", ownerPhone: "" };

export default function AdminCarsPage() {
  const [cars, setCars] = useState<Car[]>([]);
  const [msg, setMsg] = useState("Loading...");
  const [form, setForm] = useState<Record<string, string>>(empty);
  const [image, setImage] = useState<File | null>(null);
  const [editId, setEditId] = useState<number | null>(null);

  async function load() {
    const res = await fetch("/api/cars");
    const data = await res.json();
    setCars(data.cars ?? []);
    setMsg(data.cars?.length ? "" : "No cars yet.");
  }

  useEffect(() => {
    load();
  }, []);

  function set(k: string, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg("Saving...");
    const fd = new FormData();
    for (const [k, v] of Object.entries(form)) fd.append(k, v);
    if (image) fd.append("image", image);
    const url = editId ? `/api/cars/${editId}` : "/api/cars";
    const res = await fetch(url, { method: editId ? "PUT" : "POST", body: fd });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error ?? "Save failed.");
      return;
    }
    setForm(empty);
    setImage(null);
    setEditId(null);
    setMsg("Saved.");
    load();
  }

  function edit(c: Car) {
    setEditId(c.id);
    setForm({
      name: c.name,
      brand: c.brand,
      carType: c.carType,
      city: c.city,
      pricePerDay: String(c.pricePerDay),
      seats: String(c.seats),
      description: c.description,
      available: String(c.available),
      prepayPercent: String(c.prepayPercent ?? 10),
      pickupLocation: "",
      ownerPhone: "",
    });
    window.scrollTo(0, 0);
  }

  async function del(id: number) {
    if (!confirm("Remove this car?")) return;
    await fetch(`/api/cars/${id}`, { method: "DELETE" });
    load();
  }

  const field = (k: string, label: string, placeholder: string, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label className="label" htmlFor={`f-${k}`}>{label}</label>
      <input
        id={`f-${k}`}
        className="input"
        placeholder={placeholder}
        value={form[k]}
        onChange={(e) => set(k, e.target.value)}
        {...extra}
      />
    </div>
  );

  const msgTone = msg === "Saved." ? "notice-success" : /fail|error|need/i.test(msg) ? "notice-error" : "notice-info";

  return (
    <main className="page">
      <AdminHeader title="Manage cars" subtitle="Add new cars, change prices and mark cars busy." />

      <div className="mt-8 grid gap-8 lg:grid-cols-[420px_1fr]">
        <form onSubmit={save} className="card self-start p-5 sm:p-6 lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <p className="text-lg font-semibold tracking-tight">{editId ? "Edit car" : "Add a new car"}</p>
            {editId ? <span className="badge badge-accent">#{editId}</span> : null}
          </div>

          <div className="mt-5 grid gap-4">
            {field("name", "Name *", "e.g. Toyota Prius 2020")}
            <div className="grid grid-cols-2 gap-3">
              {field("brand", "Brand", "Toyota")}
              {field("carType", "Type", "Sedan, SUV…")}
              {field("city", "City *", "Tbilisi")}
              {field("pricePerDay", "Price per day *", "45", { inputMode: "decimal" })}
              {field("seats", "Seats", "4", { inputMode: "numeric" })}
              <div>
                <label className="label" htmlFor="f-prepay">Online prepay</label>
                <select id="f-prepay" className="input" value={form.prepayPercent} onChange={(e) => set("prepayPercent", e.target.value)}>
                  <option value="10">10%</option>
                  <option value="20">20%</option>
                </select>
              </div>
            </div>
            <div>
              <label className="label" htmlFor="f-avail">Status</label>
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-surface-2 p-1" id="f-avail">
                {[
                  { v: "true", l: "Free" },
                  { v: "false", l: "Busy" },
                ].map((o) => (
                  <button
                    key={o.v}
                    type="button"
                    onClick={() => set("available", o.v)}
                    className={`rounded-lg py-1.5 text-sm font-medium transition ${
                      form.available === o.v ? "bg-surface shadow-card" : "text-muted hover:text-fg"
                    }`}
                  >
                    {o.l}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label" htmlFor="f-desc">About the car</label>
              <textarea
                id="f-desc"
                rows={3}
                className="input resize-y"
                placeholder="Comfort, fuel, extras…"
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </div>

            <div className="rounded-xl border border-dashed border-line p-4">
              <p className="flex items-center gap-1.5 text-[13px] font-medium">
                <LockIcon size={14} /> Private — shown only after prepay
              </p>
              <div className="mt-3 grid gap-3">
                {field("pickupLocation", "Exact pickup place", "Street, number, parking spot")}
                {field("ownerPhone", "Owner phone", "+995 …", { type: "tel" })}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm transition hover:bg-surface-2">
              <UploadIcon size={18} className="text-muted" />
              <span className="min-w-0 flex-1 truncate">{image ? image.name : "Upload a photo"}</span>
              <span className="text-xs text-muted">{image ? "Change" : "Browse"}</span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => setImage(e.target.files?.[0] ?? null)} />
            </label>
          </div>

          <div className="mt-6 flex gap-2">
            <button className="btn btn-primary flex-1" type="submit">{editId ? "Save changes" : "Add car"}</button>
            {editId ? (
              <button type="button" className="btn btn-secondary" onClick={() => { setEditId(null); setForm(empty); }}>
                Cancel
              </button>
            ) : null}
          </div>
          {msg && msg !== "Loading..." && msg !== "No cars yet." ? (
            <p className={`notice ${msgTone} mt-4`}>{msg}</p>
          ) : null}
        </form>

        <div>
          {msg === "Loading..." ? (
            <div className="grid gap-3">
              {[0, 1, 2].map((i) => <div key={i} className="skeleton h-[88px]" />)}
            </div>
          ) : (
            <p className="text-sm text-muted">
              <span className="font-semibold text-fg">{cars.length}</span> {cars.length === 1 ? "car" : "cars"} listed
            </p>
          )}
          {msg === "No cars yet." ? (
            <div className="card mt-3 flex flex-col items-center px-6 py-14 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-surface-2 text-muted">
                <CarIcon size={22} />
              </span>
              <p className="mt-4 text-sm text-muted">No cars yet. Add your first one.</p>
            </div>
          ) : null}
          <div className="mt-3 grid gap-3">
            {cars.map((c) => (
              <div
                key={c.id}
                className={`card flex items-center gap-4 p-3 pr-4 ${editId === c.id ? "ring-2 ring-accent/40" : ""}`}
              >
                <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-surface-2">
                  {c.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.imageUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-muted/60"><CarIcon size={22} /></div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    <span className="truncate">{c.name}</span>
                    {c.available ? (
                      <span className="badge badge-success">Free</span>
                    ) : (
                      <span className="badge badge-danger">Busy</span>
                    )}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-muted">
                    <span className="inline-flex items-center gap-1"><MapPinIcon size={13} /> {c.city}</span>
                    <span>{money(c.pricePerDay)}/day</span>
                    <span>Prepay {c.prepayPercent}%</span>
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button className="btn btn-secondary btn-sm" onClick={() => edit(c)}>Edit</button>
                  <button className="btn btn-ghost btn-sm text-muted hover:text-danger" onClick={() => del(c.id)}>Remove</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
