"use client";

import { useEffect, useState } from "react";

const TELEMETRY_STEPS = [
  "LOCKING VIBE SIGNATURE...",
  "MEASURING OVERTHINKING LEVELS...",
  "DECODING LIGHTING & AURA...",
  "CONSULTING CHAI NEURAL NET...",
  "CALCULATING FINAL VIBE IQ...",
];

interface ScanOverlayProps {
  imageSrc: string;
}

export function ScanOverlay({ imageSrc }: ScanOverlayProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [fluxReadout, setFluxReadout] = useState(118);

  useEffect(() => {
    const stepTimer = window.setInterval(() => {
      setStepIndex((prev) => (prev + 1) % TELEMETRY_STEPS.length);
    }, 560);

    const fluxTimer = window.setInterval(() => {
      setFluxReadout(Math.floor(Math.random() * 111) + 75);
    }, 95);

    return () => {
      window.clearInterval(stepTimer);
      window.clearInterval(fluxTimer);
    };
  }, []);

  return (
    <div className="relative flex w-full flex-col gap-4">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-3xl border border-cyan-400/50 bg-slate-950 shadow-[0_0_40px_rgba(0,240,255,0.22)]">
        {/* Frozen snapshot */}
        <img
          src={imageSrc}
          alt="Snapshot being scanned"
          className="h-full w-full scale-[1.01] object-cover brightness-[0.8] contrast-[1.08] saturate-[1.15]"
        />

        {/* Sci-fi scanline & cyber tint */}
        <div className="scanlines pointer-events-none absolute inset-0 bg-gradient-to-b from-cyan-500/15 via-transparent to-violet-600/25" />

        {/* Subtle grid overlay */}
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(0,240,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,240,255,0.22) 1px, transparent 1px)",
            backgroundSize: "36px 36px",
          }}
        />

        {/* Corner HUD brackets */}
        <div className="pointer-events-none absolute top-4 left-4 h-8 w-8 rounded-tl-lg border-t-2 border-l-2 border-cyan-300 shadow-[-2px_-2px_10px_rgba(0,240,255,0.6)]" />
        <div className="pointer-events-none absolute top-4 right-4 h-8 w-8 rounded-tr-lg border-t-2 border-r-2 border-cyan-300 shadow-[2px_-2px_10px_rgba(0,240,255,0.6)]" />
        <div className="pointer-events-none absolute bottom-4 left-4 h-8 w-8 rounded-bl-lg border-b-2 border-l-2 border-cyan-300 shadow-[-2px_2px_10px_rgba(0,240,255,0.6)]" />
        <div className="pointer-events-none absolute bottom-4 right-4 h-8 w-8 rounded-br-lg border-b-2 border-r-2 border-cyan-300 shadow-[2px_2px_10px_rgba(0,240,255,0.6)]" />

        {/* Centered rotating targeting reticle */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="relative h-44 w-44">
            <div className="animate-reticle-spin absolute inset-0 rounded-full border border-dashed border-cyan-300/75 shadow-[0_0_24px_rgba(0,240,255,0.3)]" />
            <div className="animate-reticle-spin-reverse absolute inset-4 rounded-full border border-violet-400/70 border-t-transparent border-b-transparent" />
            <div className="animate-pulse-ring absolute inset-12 rounded-full border border-cyan-200/60" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex flex-col items-center rounded-xl bg-slate-950/60 px-3 py-1.5 backdrop-blur-sm">
                <span className="font-mono text-[9px] tracking-[0.18em] text-cyan-300 text-center">
                  TESTING YOUR IQ
                </span>
                <span className="font-mono text-2xl font-bold tabular-nums text-white drop-shadow-[0_0_10px_rgba(0,240,255,0.7)]">
                  {fluxReadout}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Sweeping laser beam */}
        <div className="animate-laser-sweep pointer-events-none absolute inset-x-0 z-10 h-1 bg-cyan-200 shadow-[0_0_18px_5px_rgba(0,240,255,0.85),0_0_38px_10px_rgba(168,85,247,0.45)]" />

        {/* Ambient glow trail */}
        <div className="animate-laser-trail pointer-events-none absolute inset-x-0 top-1/2 -mt-12 h-24 bg-gradient-to-b from-transparent via-cyan-400/20 to-transparent" />

        {/* Bottom HUD readout */}
        <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-cyan-400/30 bg-slate-950/80 p-3 backdrop-blur-md">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="truncate font-mono text-[11px] font-medium tracking-[0.14em] text-cyan-200">
              {TELEMETRY_STEPS[stepIndex]}
            </span>
            <span className="shrink-0 font-mono text-[10px] tracking-[0.12em] text-violet-300">
              AI ACTIVE
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
            <div className="animate-scan-progress h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-violet-500 shadow-[0_0_12px_rgba(0,240,255,0.7)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
