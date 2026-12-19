"use client";

import { ScanFace } from "lucide-react";

type AppPhase = "camera" | "scanning" | "result" | "error";

interface ScannerHeaderProps {
  phase: AppPhase;
}

const STATUS_META: Record<
  AppPhase,
  { label: string; dotClass: string; textClass: string }
> = {
  camera: {
    label: "READY",
    dotClass: "bg-emerald-400 shadow-[0_0_8px_#34d399]",
    textClass: "text-emerald-300",
  },
  scanning: {
    label: "SCANNING",
    dotClass: "bg-cyan-400 shadow-[0_0_8px_#00f0ff] animate-pulse",
    textClass: "text-cyan-300",
  },
  result: {
    label: "COMPLETE",
    dotClass: "bg-violet-400 shadow-[0_0_8px_#a855f7]",
    textClass: "text-violet-300",
  },
  error: {
    label: "RETRY",
    dotClass: "bg-amber-400 shadow-[0_0_8px_#f59e0b]",
    textClass: "text-amber-300",
  },
};

export function ScannerHeader({ phase }: ScannerHeaderProps) {
  const status = STATUS_META[phase];

  return (
    <header className="flex w-full items-center justify-between px-1 py-2">
      <div className="flex items-center gap-2.5">
        <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-400/10 shadow-[0_0_20px_rgba(0,240,255,0.2)]">
          <ScanFace className="h-5 w-5 text-cyan-300" />
        </div>
        <div className="leading-tight">
          <h1 className="font-display text-lg font-bold tracking-tight text-white">
            Your <span className="text-cyan-300">IQ</span>{" "}
            <span className="font-medium text-slate-300">Scanner</span>
          </h1>
          <p className="font-mono text-[10px] tracking-[0.06em] text-slate-400">
            Abh pata chalega tujhe teri aukat
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 backdrop-blur-md">
        <span className={`h-2 w-2 rounded-full ${status.dotClass}`} />
        <span
          className={`font-mono text-[10px] font-medium tracking-[0.16em] ${status.textClass}`}
        >
          {status.label}
        </span>
      </div>
    </header>
  );
}
