import Link from "next/link";
import { redirect } from "next/navigation";
import { getUserFromSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { ArrowRightIcon, CalendarIcon, CarIcon, CheckIcon, MailIcon, ShieldCheckIcon } from "@/components/icons";

const LICENCE_LABEL: Record<string, { text: string; cls: string }> = {
  VERIFIED: { text: "Verified", cls: "badge-success" },
  PENDING: { text: "Waiting for review", cls: "badge-warn" },
  REJECTED: { text: "Not accepted", cls: "badge-danger" },
  NONE: { text: "Not started", cls: "badge-neutral" },
};

export default async function ProfilePage() {
  const user = await getUserFromSession();
  if (!user) redirect("/login");

  const full = await db.user.findUnique({ where: { id: user.id } });
  const v = await db.verification.findUnique({ where: { userId: user.id } });

  const gmailOk = !!full?.emailVerified;
  const licence = v?.status ?? "NONE";
  const licenceOk = licence === "VERIFIED";
  const lic = LICENCE_LABEL[licence] ?? LICENCE_LABEL.NONE;
  const ready = gmailOk && licenceOk;

  return (
    <main className="page-narrow max-w-2xl">
      <div className="flex items-center gap-4">
        <span className="flex size-16 items-center justify-center rounded-2xl bg-accent-soft text-2xl font-semibold text-accent-strong uppercase">
          {user.name.slice(0, 1)}
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight">{user.name}</h1>
          <p className="truncate text-sm text-muted">{user.email}</p>
          <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted">
            <CalendarIcon size={12} /> Member since{" "}
            {new Date(user.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </p>
        </div>
      </div>

      <section className="card mt-8 overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <p className="font-semibold">Ready to rent</p>
            <p className="text-sm text-muted">
              {ready ? "You’re all set. Pick a car and go." : "Finish both checks to unlock renting."}
            </p>
          </div>
          <span className={`badge ${ready ? "badge-success" : "badge-neutral"}`}>
            {(gmailOk ? 1 : 0) + (licenceOk ? 1 : 0)}/2 done
          </span>
        </div>

        <div className="flex items-center gap-4 px-5 py-4">
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${gmailOk ? "bg-success-soft text-success" : "bg-surface-2 text-muted"}`}>
            {gmailOk ? <CheckIcon size={18} /> : <MailIcon size={18} />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-medium">Gmail confirmed</p>
            <p className="text-sm text-muted">{gmailOk ? "Your email is confirmed." : "Enter the 6-digit code we sent you."}</p>
          </div>
          {gmailOk ? (
            <span className="badge badge-success">Done</span>
          ) : (
            <Link href="/verify-email" className="btn btn-primary btn-sm">Confirm</Link>
          )}
        </div>

        <div className="flex items-center gap-4 border-t border-line px-5 py-4">
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${licenceOk ? "bg-success-soft text-success" : "bg-surface-2 text-muted"}`}>
            {licenceOk ? <CheckIcon size={18} /> : <ShieldCheckIcon size={18} />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 font-medium">
              Licence verified <span className={`badge ${lic.cls}`}>{lic.text}</span>
            </p>
            <p className="text-sm text-muted">{v?.reason || "Licence photo plus a quick live selfie."}</p>
          </div>
          {licenceOk ? null : (
            <Link href="/verify" className="btn btn-secondary btn-sm">
              {licence === "NONE" ? "Start" : "Open"}
            </Link>
          )}
        </div>
      </section>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Link href="/bookings" className="card group flex items-center gap-4 p-5 transition hover:shadow-lift">
          <span className="flex size-10 items-center justify-center rounded-xl bg-surface-2"><CalendarIcon size={18} /></span>
          <span className="flex-1 font-medium">My bookings</span>
          <ArrowRightIcon size={16} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-fg" />
        </Link>
        <Link href="/cars" className="card group flex items-center gap-4 p-5 transition hover:shadow-lift">
          <span className="flex size-10 items-center justify-center rounded-xl bg-surface-2"><CarIcon size={18} /></span>
          <span className="flex-1 font-medium">Browse cars</span>
          <ArrowRightIcon size={16} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-fg" />
        </Link>
      </div>
    </main>
  );
}
