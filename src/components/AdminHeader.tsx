"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin/cars", label: "Cars" },
  { href: "/admin/bookings", label: "Rents" },
  { href: "/admin", label: "Licence checks" },
];

export default function AdminHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const pathname = usePathname();
  return (
    <div>
      <p className="eyebrow">Admin</p>
      <h1 className="page-title mt-2">{title}</h1>
      {subtitle ? <p className="page-sub">{subtitle}</p> : null}
      <div className="mt-6 inline-flex rounded-xl border border-line bg-surface p-1">
        {TABS.map((t) => {
          const active = pathname === t.href;
          return (
            <Link
              key={t.href}
              href={t.href}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                active ? "bg-primary text-primary-fg shadow-sm" : "text-muted hover:text-fg"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
