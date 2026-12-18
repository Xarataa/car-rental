"use client";

import { useEffect, useState } from "react";
import AdminHeader from "@/components/AdminHeader";
import { CheckIcon, ShieldCheckIcon, XIcon } from "@/components/icons";

type Item = {
  id: number;
  userId: number;
  status: string;
  idFrontUrl: string;
  selfieUrl: string;
  faceScore: number | null;
  faceMatch: boolean;
  reason: string | null;
  user: { id: number; name: string; email: string };
};

const STATUS_CLS: Record<string, string> = {
  VERIFIED: "badge-success",
  PENDING: "badge-warn",
  REJECTED: "badge-danger",
};

export default function AdminPage() {
  const [list, setList] = useState<Item[]>([]);
  const [msg, setMsg] = useState("Loading...");

  async function load() {
    setMsg("Loading...");
    const res = await fetch("/api/admin/verifications");
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error ?? "Need login.");
      return;
    }
    setList(data.list);
    setMsg(data.list.length ? "" : "No uploads yet.");
  }

  useEffect(() => {
    load();
  }, []);

  async function act(userId: number, action: "approve" | "reject") {
    const reason = action === "reject" ? prompt("Why reject?") ?? "" : "";
    const res = await fetch("/api/admin/verify-action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, action, reason }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error ?? "Failed");
      return;
    }
    load();
  }

  return (
    <main className="page max-w-4xl">
      <AdminHeader title="Licence checks" subtitle="Demo admin — any logged-in user can open this for now." />

      {msg === "Loading..." && list.length === 0 ? (
        <div className="mt-8 grid gap-4">
          <div className="skeleton h-64" />
        </div>
      ) : msg ? (
        <div className="card mt-8 flex flex-col items-center px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-surface-2 text-muted">
            <ShieldCheckIcon size={22} />
          </span>
          <p className="mt-4 text-sm text-muted">{msg}</p>
        </div>
      ) : null}

      <div className="mt-8 grid gap-5">
        {list.map((v) => {
          const score = v.faceScore !== null ? Number(v.faceScore) : null;
          return (
            <div key={v.id} className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent-strong uppercase">
                    {v.user.name.slice(0, 1)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{v.user.name}</p>
                    <p className="truncate text-sm text-muted">{v.user.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {score !== null ? (
                    <span className={`badge ${score <= 0.55 ? "badge-success" : score <= 0.65 ? "badge-warn" : "badge-danger"}`}>
                      Score {score.toFixed(3)}
                    </span>
                  ) : (
                    <span className="badge badge-neutral">No score</span>
                  )}
                  <span className={`badge ${STATUS_CLS[v.status] ?? "badge-neutral"}`}>{v.status}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-5">
                {[
                  { src: v.idFrontUrl, label: "Licence" },
                  { src: v.selfieUrl, label: "Live selfie" },
                ].map((img) => (
                  <figure key={img.label}>
                    <a href={img.src} target="_blank" rel="noreferrer" className="block aspect-[4/3] overflow-hidden rounded-xl bg-surface-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.src} alt={img.label} className="h-full w-full object-contain transition hover:scale-[1.02]" />
                    </a>
                    <figcaption className="mt-1.5 text-xs text-muted">{img.label}</figcaption>
                  </figure>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface-2/40 px-5 py-3.5">
                <p className="text-sm text-muted">{v.reason || " "}</p>
                <div className="flex gap-2">
                  <button onClick={() => act(v.userId, "reject")} className="btn btn-danger btn-sm">
                    <XIcon size={14} /> Reject
                  </button>
                  <button onClick={() => act(v.userId, "approve")} className="btn btn-success btn-sm">
                    <CheckIcon size={14} /> Approve
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
