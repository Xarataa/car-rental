"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AlertIcon, ArrowRightIcon, CameraIcon, CheckIcon, ChevronLeftIcon, InfoIcon, UploadIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

type Status = "NONE" | "PENDING" | "VERIFIED" | "REJECTED";

export default function VerifyPage() {
  const [modelsOk, setModelsOk] = useState(false);
  const [modelMsg, setModelMsg] = useState("Loading face check...");
  const [step, setStep] = useState<1 | 2>(1);
  const [idFile, setIdFile] = useState<File | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [idUrl, setIdUrl] = useState("");
  const [selfieUrl, setSelfieUrl] = useState("");
  const [checking, setChecking] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [faceScore, setFaceScore] = useState<number | null>(null);
  const [idFaces, setIdFaces] = useState(0);
  const [selfieFaces, setSelfieFaces] = useState(0);
  const [msg, setMsg] = useState("");
  const [status, setStatus] = useState<Status>("NONE");
  const [reason, setReason] = useState("");
  const [camOn, setCamOn] = useState(false);
  const [camError, setCamError] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const faceapi = await import("@vladmandic/face-api");
        const url = "/models";
        await faceapi.nets.tinyFaceDetector.loadFromUri(url);
        await faceapi.nets.faceLandmark68Net.loadFromUri(url);
        await faceapi.nets.faceRecognitionNet.loadFromUri(url);
        setModelsOk(true);
        setModelMsg("Face check is ready.");
      } catch {
        setModelMsg("Face models did not load. You can still upload, admin will check.");
        setModelsOk(false);
      }
    }
    load();
    fetch("/api/verify/status")
      .then((r) => r.json())
      .then((d) => {
        if (d.status) setStatus(d.status);
        if (d.reason) setReason(d.reason);
      })
      .catch(() => {});
    return () => {
      if (idUrl) URL.revokeObjectURL(idUrl);
      if (selfieUrl) URL.revokeObjectURL(selfieUrl);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function pickId(f: File | undefined) {
    if (!f) return;
    setIdFile(f);
    setIdUrl(URL.createObjectURL(f));
    setFaceScore(null);
    setMsg("");
  }

  function pickSelfieFile(f: File | undefined) {
    if (!f) return;
    setSelfieFile(f);
    setSelfieUrl(URL.createObjectURL(f));
    setFaceScore(null);
    setMsg("");
  }

  async function startCamera() {
    setCamError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCamOn(true);
    } catch {
      setCamError("Camera is blocked. Allow camera or upload a selfie file below.");
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamOn(false);
  }

  async function captureLive() {
    const video = videoRef.current;
    if (!video) return;
    const w = video.videoWidth || 640;
    const h = video.videoHeight || 480;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    // Mirror for front camera so text looks right
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((res) =>
      canvas.toBlob((b) => res(b), "image/jpeg", 0.92)
    );
    if (!blob) {
      setMsg("Live picture failed. Try again.");
      return;
    }
    const file = new File([blob], "live-selfie.jpg", { type: "image/jpeg" });
    pickSelfieFile(file);
    setMsg("Live picture taken. Now press Check faces, then Upload for approval.");
  }

  function distance(a: Float32Array, b: Float32Array) {
    let sum = 0;
    for (let i = 0; i < a.length; i++) {
      const d = a[i] - b[i];
      sum += d * d;
    }
    return Math.sqrt(sum);
  }

  async function runCheck() {
    if (!idFile || !selfieFile) {
      setMsg("Licence photo and live selfie are both needed.");
      return;
    }
    if (!modelsOk) {
      setMsg("Face models not ready. Upload anyway for manual approval.");
      await upload(null, 0, 0);
      return;
    }
    setChecking(true);
    setMsg("Checking faces...");
    try {
      const faceapi = await import("@vladmandic/face-api");
      const idImg = await faceapi.bufferToImage(idFile);
      const selfImg = await faceapi.bufferToImage(selfieFile);
      const idDet = await faceapi
        .detectSingleFace(idImg, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptor();
      const selfDet = await faceapi
        .detectSingleFace(selfImg, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptor();

      const nId = idDet ? 1 : 0;
      const nSelf = selfDet ? 1 : 0;
      setIdFaces(nId);
      setSelfieFaces(nSelf);

      if (!idDet || !selfDet) {
        setMsg("Face not clear in one photo. Try clear photos, then upload for approval.");
        await upload(null, nId, nSelf);
        return;
      }

      const score = distance(idDet.descriptor, selfDet.descriptor);
      setFaceScore(score);
      setMsg(
        score <= 0.55
          ? `Faces look the same (${score.toFixed(2)}). Press Upload for approval.`
          : score <= 0.65
            ? `Faces are close (${score.toFixed(2)}). Upload for manual approval.`
            : `Faces look different (${score.toFixed(2)}). Use your own licence and live selfie.`
      );
    } catch {
      setMsg("Face check failed. Upload anyway for manual approval.");
    } finally {
      setChecking(false);
    }
  }

  async function upload(
    score: number | null = faceScore,
    nId: number = idFaces,
    nSelf: number = selfieFaces
  ) {
    if (!idFile || !selfieFile) {
      setMsg("Licence photo and live selfie are both needed.");
      return;
    }
    setUploading(true);
    setMsg("Sending to approval...");
    try {
      const fd = new FormData();
      fd.append("idFront", idFile);
      fd.append("selfie", selfieFile);
      if (score !== null) fd.append("faceScore", String(score));
      fd.append("idFaces", String(nId || (idFile ? 1 : 0)));
      fd.append("selfieFaces", String(nSelf || (selfieFile ? 1 : 0)));

      const res = await fetch("/api/verify/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error ?? "Upload failed.");
        return;
      }
      stopCamera();
      setStatus(data.status);
      setReason(data.reason ?? "");
      setMsg(
        data.status === "VERIFIED"
          ? "Good! You are verified now."
          : data.status === "PENDING"
            ? "Live picture sent to approval. Wait a bit."
            : `Not accepted: ${data.reason ?? ""}`
      );
    } catch {
      setMsg("Upload failed. Try again.");
    } finally {
      setUploading(false);
    }
  }

  const STATUS: Record<Status, { text: string; cls: string }> = {
    NONE: { text: "Not started", cls: "badge-neutral" },
    PENDING: { text: "Waiting for review", cls: "badge-warn" },
    VERIFIED: { text: "Verified", cls: "badge-success" },
    REJECTED: { text: "Not accepted", cls: "badge-danger" },
  };
  const s = STATUS[status] ?? STATUS.NONE;
  const msgTone = msg.startsWith("Good")
    ? "notice-success"
    : /fail|different|Not accepted|needed/i.test(msg)
      ? "notice-error"
      : "notice-info";

  return (
    <main className="page-narrow max-w-2xl">
      <p className="eyebrow">Identity check</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Verify your licence</h1>
        <span className={`badge ${s.cls}`}>{s.text}</span>
      </div>
      <p className="page-sub">
        Upload a photo of your driving licence, then take a live selfie. We compare the faces so only real owners can rent.
      </p>

      {status === "VERIFIED" ? (
        <div className="notice notice-success mt-6">
          <CheckIcon size={16} className="mt-0.5 shrink-0" />
          <p>
            You’re verified and can rent any car.{" "}
            <Link href="/cars" className="font-semibold underline underline-offset-2">Browse cars</Link>
          </p>
        </div>
      ) : reason ? (
        <p className="notice notice-warn mt-6">
          <InfoIcon size={16} className="mt-0.5 shrink-0" /> {reason}
        </p>
      ) : null}

      <ol className="mt-8 flex items-center gap-3">
        {[
          { n: 1, label: "Licence photo" },
          { n: 2, label: "Live selfie" },
        ].map((x) => {
          const active = step === x.n;
          const done = step > x.n;
          return (
            <li key={x.n} className={`flex items-center gap-3 ${x.n === 1 ? "flex-1" : ""}`}>
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                  done
                    ? "bg-success text-white dark:text-[#0f0d0c]"
                    : active
                      ? "bg-primary text-primary-fg"
                      : "border border-line text-muted"
                }`}
              >
                {done ? <CheckIcon size={15} strokeWidth={2.5} /> : x.n}
              </span>
              <span className={`text-sm whitespace-nowrap ${active ? "font-semibold" : "text-muted"}`}>{x.label}</span>
              {x.n === 1 ? <span className="h-px flex-1 bg-line" /> : null}
            </li>
          );
        })}
      </ol>

      {step === 1 ? (
        <div className="card mt-5 p-5 sm:p-6">
          <p className="font-semibold">Upload your licence</p>
          <p className="mt-1 text-sm text-muted">Front side, all four corners visible, your face clear.</p>

          <label className="mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-surface-2/50 px-4 py-8 text-center transition hover:border-accent/50 hover:bg-accent-soft/40">
            {idUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={idUrl} alt="Licence preview" className="max-h-52 rounded-xl shadow-card" />
            ) : (
              <>
                <span className="flex size-12 items-center justify-center rounded-full bg-surface text-muted shadow-card">
                  <UploadIcon size={20} />
                </span>
                <span className="text-sm font-medium">Click to choose a photo</span>
                <span className="text-xs text-muted">JPG or PNG</span>
              </>
            )}
            {idUrl ? <span className="text-xs font-medium text-muted">Click to change</span> : null}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => pickId(e.target.files?.[0])}
            />
          </label>

          {idFile ? (
            <div className="notice notice-warn mt-4">
              <CameraIcon size={16} className="mt-0.5 shrink-0" />
              <p>
                <strong>Next: live selfie.</strong> Look at the camera in good light — no glasses, no hat. The picture goes to
                review with your licence.
              </p>
            </div>
          ) : null}

          <div className="mt-5 flex justify-end">
            <button disabled={!idFile} onClick={() => setStep(2)} className="btn btn-primary">
              Continue <ArrowRightIcon size={16} />
            </button>
          </div>
        </div>
      ) : (
        <div className="card mt-5 p-5 sm:p-6">
          <p className="font-semibold">Take a live selfie</p>
          <p className="mt-1 text-sm text-muted">It will be sent for approval together with your licence.</p>

          <div className="relative mt-4 aspect-[4/3] overflow-hidden rounded-2xl bg-[#1c1917]">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`h-full w-full object-cover ${camOn ? "" : "hidden"}`}
              style={{ transform: "scaleX(-1)" }}
            />
            {camOn ? (
              <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="aspect-[3/4] h-[70%] rounded-[50%] border-2 border-dashed border-white/50" />
              </div>
            ) : selfieUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={selfieUrl} alt="Selfie preview" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-white/70">
                <CameraIcon size={36} strokeWidth={1.4} />
                <span className="text-sm">Camera is off</span>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {!camOn ? (
              <button onClick={startCamera} className="btn btn-primary">
                <CameraIcon size={16} /> {selfieUrl ? "Retake with camera" : "Open camera"}
              </button>
            ) : (
              <>
                <button onClick={captureLive} className="btn btn-accent">
                  <CameraIcon size={16} /> Take picture
                </button>
                <button onClick={stopCamera} className="btn btn-secondary">Close camera</button>
              </>
            )}
            <label className="btn btn-ghost cursor-pointer text-muted">
              <UploadIcon size={16} /> Upload a file instead
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => pickSelfieFile(e.target.files?.[0])}
              />
            </label>
          </div>
          {camError ? (
            <p className="notice notice-error mt-3">
              <AlertIcon size={16} className="mt-0.5 shrink-0" /> {camError}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-5">
            <button onClick={() => setStep(1)} className="btn btn-ghost">
              <ChevronLeftIcon size={16} /> Back
            </button>
            <div className="flex flex-wrap gap-2">
              <button onClick={runCheck} disabled={checking || uploading} className="btn btn-secondary">
                {checking ? "Checking…" : "Check faces"}
              </button>
              <button onClick={() => upload()} disabled={uploading || checking} className="btn btn-primary">
                {uploading ? "Sending…" : "Send for approval"}
              </button>
            </div>
          </div>
        </div>
      )}

      {faceScore !== null ? (
        <div className="card mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 p-4 text-sm">
          <span>
            <span className="text-muted">Face score</span>{" "}
            <strong className="font-mono">{faceScore.toFixed(3)}</strong>
            <span className="text-xs text-muted"> (lower = same person)</span>
          </span>
          <span className="text-muted">Licence faces: <strong className="text-fg">{idFaces}</strong></span>
          <span className="text-muted">Selfie faces: <strong className="text-fg">{selfieFaces}</strong></span>
        </div>
      ) : null}
      {msg ? (
        <p className={`notice ${msgTone} mt-4`}>
          <InfoIcon size={16} className="mt-0.5 shrink-0" /> {msg}
        </p>
      ) : null}

      <p className="mt-6 flex items-center gap-2 text-xs text-muted">
        <span className={`size-1.5 rounded-full ${modelsOk ? "bg-success" : "bg-warn"}`} />
        {modelMsg}
      </p>
    </main>
  );
}
