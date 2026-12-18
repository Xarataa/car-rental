"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AuthCard from "@/components/AuthCard";
import { AlertIcon, CheckIcon, InfoIcon, MailIcon } from "@/components/icons";

export default function VerifyEmailPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [demoCode, setDemoCode] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    const d = sessionStorage.getItem("demoCode");
    if (d) setDemoCode(d);
    fetch("/api/auth/verify-email")
      .then((r) => r.json())
      .then((data) => {
        if (data.email) setEmail(data.email);
        if (data.emailVerified) router.push("/profile");
      })
      .catch(() => {});
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMsg("");
    const res = await fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Wrong code.");
      return;
    }
    sessionStorage.removeItem("demoCode");
    router.push("/profile");
    router.refresh();
  }

  async function resend() {
    setError("");
    setMsg("");
    const res = await fetch("/api/auth/send-code", { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed.");
      return;
    }
    if (data.demoCode) {
      setDemoCode(String(data.demoCode));
      sessionStorage.setItem("demoCode", String(data.demoCode));
    }
    setMsg(data.emailSent ? "Code sent to your Gmail." : "New demo code made.");
  }

  return (
    <AuthCard
      icon={<MailIcon size={22} />}
      title="Check your Gmail"
      subtitle={
        <>
          We sent a 6-digit code{email ? <> to <strong className="text-fg">{email}</strong></> : null}. It expires in 15 minutes.
        </>
      }
      footer={
        <>
          Didn’t get it?{" "}
          <button onClick={resend} className="link cursor-pointer">Send a new code</button>
        </>
      }
    >
      {demoCode ? (
        <p className="notice notice-warn mb-4">
          <InfoIcon size={16} className="mt-0.5 shrink-0" />
          <span>
            Demo mode — your code is <strong className="font-mono tracking-widest">{demoCode}</strong>
          </span>
        </p>
      ) : null}
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div>
          <label className="label" htmlFor="code">Verification code</label>
          <input
            id="code"
            className="input py-3.5 text-center font-mono text-2xl tracking-[0.5em]"
            placeholder="••••••"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </div>
        {error ? (
          <p className="notice notice-error">
            <AlertIcon size={16} className="mt-0.5 shrink-0" />
            {error}
          </p>
        ) : null}
        {msg ? (
          <p className="notice notice-success">
            <CheckIcon size={16} className="mt-0.5 shrink-0" />
            {msg}
          </p>
        ) : null}
        <button className="btn btn-primary btn-lg w-full" type="submit">
          Confirm code
        </button>
      </form>
    </AuthCard>
  );
}
