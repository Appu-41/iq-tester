"use client";

import { useState } from "react";
import { AlertTriangle, RotateCcw, Camera } from "lucide-react";
import { CameraStage } from "@/components/CameraStage";
import { ResultCard } from "@/components/ResultCard";
import { ScanOverlay } from "@/components/ScanOverlay";
import { ScannerHeader } from "@/components/ScannerHeader";
import {
  MIN_SCAN_DURATION_MS,
  type ScanErrorResponse,
  type ScanResult,
} from "@/lib/types";

type AppPhase = "camera" | "scanning" | "result" | "error";

export default function HomePage() {
  const [phase, setPhase] = useState<AppPhase>("camera");
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [errorInfo, setErrorInfo] = useState<{
    message: string;
    code?: ScanErrorResponse["code"];
  } | null>(null);

  const runScan = async (dataUrl: string) => {
    setCapturedImage(dataUrl);
    setScanResult(null);
    setErrorInfo(null);
    setPhase("scanning");

    const minDelay = new Promise<void>((resolve) => {
      window.setTimeout(resolve, MIN_SCAN_DURATION_MS);
    });

    const apiCall = (async (): Promise<
      { ok: true; data: ScanResult } | { ok: false; err: ScanErrorResponse }
    > => {
      try {
        const res = await fetch("/api/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: dataUrl }),
        });

        const payload = await res.json().catch(() => null);
        if (!res.ok) {
          return {
            ok: false,
            err: {
              error:
                payload?.error ||
                "Something went wrong while scanning your vibe. Please try again!",
              code: payload?.code,
            },
          };
        }

        return { ok: true, data: payload as ScanResult };
      } catch {
        return {
          ok: false,
          err: {
            error: "Network hiccup! Check your connection and try scanning again.",
            code: "API_ERROR",
          },
        };
      }
    })();

    const [, apiOutcome] = await Promise.all([minDelay, apiCall]);

    if (apiOutcome.ok) {
      setScanResult(apiOutcome.data);
      setPhase("result");
    } else {
      setErrorInfo({
        message: apiOutcome.err.error,
        code: apiOutcome.err.code,
      });
      setPhase("error");
    }
  };

  const handleRetryScan = () => {
    if (capturedImage) {
      runScan(capturedImage);
    } else {
      handleScanAgain();
    }
  };

  const handleScanAgain = () => {
    setCapturedImage(null);
    setScanResult(null);
    setErrorInfo(null);
    setPhase("camera");
  };

  const handleCameraInputError = (message: string) => {
    setErrorInfo({ message });
    setPhase("error");
  };

  return (
    <div className="bg-cyber-grid relative flex min-h-dvh w-full flex-col items-center px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <div className="flex w-full max-w-md flex-1 flex-col gap-4">
        <ScannerHeader phase={phase} />

        <main className="flex flex-1 flex-col justify-center">
          {phase === "camera" && (
            <CameraStage
              onCapture={runScan}
              onError={handleCameraInputError}
            />
          )}

          {phase === "scanning" && capturedImage && (
            <ScanOverlay imageSrc={capturedImage} />
          )}

          {phase === "result" && capturedImage && scanResult && (
            <ResultCard
              imageSrc={capturedImage}
              result={scanResult}
              onScanAgain={handleScanAgain}
            />
          )}

          {phase === "error" && (
            <div className="animate-result-reveal flex flex-col items-center gap-5 rounded-3xl border border-amber-400/35 bg-slate-950/85 p-6 text-center shadow-[0_0_32px_rgba(245,158,11,0.12)] backdrop-blur-xl">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/10">
                <AlertTriangle className="h-8 w-8 text-amber-300" />
              </div>

              <div className="space-y-2">
                <h2 className="font-display text-xl font-bold text-white">
                  {errorInfo?.code === "MISSING_API_KEY"
                    ? "API Key Needed"
                    : "Scan Interrupted"}
                </h2>
                <p className="text-sm leading-relaxed text-slate-300">
                  {errorInfo?.message || "Could not complete the scan."}
                </p>
                {errorInfo?.code === "MISSING_API_KEY" && (
                  <p className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 font-mono text-[11px] text-cyan-200">
                    Copy <span className="text-white">.env.example</span> →{" "}
                    <span className="text-white">.env.local</span> and set{" "}
                    <span className="text-amber-300">GEMINI_API_KEY</span>.
                  </p>
                )}
              </div>

              <div className="flex w-full flex-col gap-2.5">
                {capturedImage && (
                  <button
                    type="button"
                    onClick={handleRetryScan}
                    className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-violet-500 px-5 text-sm font-bold text-slate-950 transition hover:brightness-110 active:scale-[0.98]"
                  >
                    <RotateCcw className="h-4 w-4 stroke-[2.5]" />
                    <span>Retry Scan</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleScanAgain}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 text-sm font-medium text-slate-200 transition hover:bg-white/10 active:scale-[0.98]"
                >
                  <Camera className="h-4 w-4 text-cyan-300" />
                  <span>Back to Camera</span>
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
