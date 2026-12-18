"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { MapPinIcon, SearchIcon, XIcon } from "./icons";

export default function SearchBar({ cities }: { cities: string[] }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [city, setCity] = useState(sp.get("city") ?? "");
  const [minPrice, setMinPrice] = useState(sp.get("minPrice") ?? "");
  const [maxPrice, setMaxPrice] = useState(sp.get("maxPrice") ?? "");

  function search() {
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (city.trim()) p.set("city", city.trim());
    if (minPrice.trim()) p.set("minPrice", minPrice.trim());
    if (maxPrice.trim()) p.set("maxPrice", maxPrice.trim());
    router.push(`/cars${p.toString() ? `?${p.toString()}` : ""}`);
  }

  function clear() {
    setQ("");
    setCity("");
    setMinPrice("");
    setMaxPrice("");
    router.push("/cars");
  }

  const hasAny = q || city || minPrice || maxPrice;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        search();
      }}
      className="card mt-8 p-4 sm:p-5"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1.2fr_0.8fr_0.8fr]">
        <div>
          <label className="label" htmlFor="sb-q">Search</label>
          <div className="relative">
            <SearchIcon size={17} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
            <input
              id="sb-q"
              className="input pl-10"
              placeholder="Car, brand or type"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="sb-city">City</label>
          <div className="relative">
            <MapPinIcon size={17} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
            <select id="sb-city" className="input pl-10" value={city} onChange={(e) => setCity(e.target.value)}>
              <option value="">All cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="sb-min">Min $/day</label>
          <input
            id="sb-min"
            className="input"
            placeholder="0"
            inputMode="numeric"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="sb-max">Max $/day</label>
          <input
            id="sb-max"
            className="input"
            placeholder="Any"
            inputMode="numeric"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
          />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="submit" className="btn btn-primary">
          <SearchIcon size={16} /> Search
        </button>
        {hasAny ? (
          <button type="button" onClick={clear} className="btn btn-ghost text-muted">
            <XIcon size={16} /> Clear filters
          </button>
        ) : null}
      </div>
    </form>
  );
}
