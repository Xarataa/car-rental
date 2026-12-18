"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CarIcon, ChevronDownIcon, LogOutIcon, MenuIcon, XIcon } from "./icons";

type User = { id: number; name: string; email: string } | null;

const MAIN = [
  { href: "/cars", label: "Cars" },
  { href: "/bookings", label: "My bookings" },
  { href: "/verify", label: "Verify licence" },
];

const ADMIN = [
  { href: "/admin/cars", label: "Manage cars" },
  { href: "/admin/bookings", label: "All rents" },
  { href: "/admin", label: "Licence checks" },
];

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(href + "/");
}

export default function Nav() {
  const [user, setUser] = useState<User>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const adminRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user ?? null))
      .catch(() => setUser(null));
  }, [pathname]);

  // Close the admin dropdown when clicking anywhere else
  useEffect(() => {
    if (!adminOpen) return;
    function onDown(e: MouseEvent) {
      if (adminRef.current && !adminRef.current.contains(e.target as Node)) setAdminOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [adminOpen]);

  function closeAll() {
    setMenuOpen(false);
    setAdminOpen(false);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    closeAll();
    router.push("/");
    router.refresh();
  }

  const adminActive = ADMIN.some((a) => isActive(pathname, a.href));

  const linkCls = (active: boolean) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      active ? "bg-surface-2 text-fg" : "text-muted hover:bg-surface-2 hover:text-fg"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/80 backdrop-blur-lg">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" onClick={closeAll} className="flex items-center gap-2.5 font-semibold tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-white dark:text-[#1c1917]">
            <CarIcon size={18} strokeWidth={2} />
          </span>
          Car Rental
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {MAIN.map((l) => (
            <Link key={l.href} href={l.href} className={linkCls(isActive(pathname, l.href))}>
              {l.label}
            </Link>
          ))}
          <div ref={adminRef} className="relative">
            <button
              type="button"
              onClick={() => setAdminOpen((o) => !o)}
              aria-expanded={adminOpen}
              className={`${linkCls(adminActive)} inline-flex items-center gap-1`}
            >
              Admin <ChevronDownIcon size={14} className={`transition ${adminOpen ? "rotate-180" : ""}`} />
            </button>
            {adminOpen ? (
              <div className="card absolute right-0 mt-2 w-48 p-1.5 shadow-lift">
                {ADMIN.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={closeAll}
                    className={`block rounded-lg px-3 py-2 text-sm transition ${
                      isActive(pathname, l.href) ? "bg-surface-2 font-medium" : "hover:bg-surface-2"
                    }`}
                  >
                    {l.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <Link href="/profile" className="flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-sm font-medium transition hover:bg-surface-2">
                <span className="flex size-7 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent-strong uppercase">
                  {user.name.slice(0, 1)}
                </span>
                {user.name}
              </Link>
              <button onClick={logout} className="btn btn-ghost btn-sm text-muted" title="Log out">
                <LogOutIcon size={16} />
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm">Log in</Link>
              <Link href="/register" className="btn btn-primary btn-sm">Sign up</Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="btn btn-ghost -mr-2 px-2.5 md:hidden"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <XIcon size={20} /> : <MenuIcon size={20} />}
        </button>
      </nav>

      {menuOpen ? (
        <div className="border-t border-line bg-canvas px-4 pt-3 pb-5 md:hidden">
          <div className="flex flex-col gap-1">
            {MAIN.map((l) => (
              <Link key={l.href} href={l.href} onClick={closeAll} className={linkCls(isActive(pathname, l.href))}>
                {l.label}
              </Link>
            ))}
          </div>
          <p className="mt-4 mb-1 px-3 text-xs font-semibold tracking-[0.14em] text-muted uppercase">Admin</p>
          <div className="flex flex-col gap-1">
            {ADMIN.map((l) => (
              <Link key={l.href} href={l.href} onClick={closeAll} className={linkCls(isActive(pathname, l.href))}>
                {l.label}
              </Link>
            ))}
          </div>
          <div className="mt-4 border-t border-line pt-4">
            {user ? (
              <div className="flex items-center justify-between gap-2">
                <Link href="/profile" onClick={closeAll} className="flex items-center gap-2 text-sm font-medium">
                  <span className="flex size-8 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent-strong uppercase">
                    {user.name.slice(0, 1)}
                  </span>
                  {user.name}
                </Link>
                <button onClick={logout} className="btn btn-secondary btn-sm">
                  <LogOutIcon size={15} /> Log out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/login" onClick={closeAll} className="btn btn-secondary">Log in</Link>
                <Link href="/register" onClick={closeAll} className="btn btn-primary">Sign up</Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
