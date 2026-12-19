"use client";

import { useEffect, useId, useState } from "react";
import { MAX_IQ, MIN_IQ, getIqTier } from "@/lib/types";

interface IqMeterProps {
  score: number;
}

const SIZE = 220;
const STROKE = 14;
const RADIUS = 86;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
// 240-degree sweep gauge
const ARC_FRACTION = 240 / 360;
const ARC_LENGTH = CIRCUMFERENCE * ARC_FRACTION;

export function IqMeter({ score }: IqMeterProps) {
  const gradientId = useId();
  const tier = getIqTier(score);
  const [displayScore, setDisplayScore] = useState(MIN_IQ);
  const [progress, setProgress] = useState(0);

  const normalized = Math.max(
    0,
    Math.min(1, (score - MIN_IQ) / (MAX_IQ - MIN_IQ))
  );

  useEffect(() => {
    const duration = 1200;
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // easeOutExpo-ish curve for a satisfying settle
      const eased = 1 - Math.pow(1 - t, 3);

      setProgress(normalized * eased);
      setDisplayScore(Math.round(MIN_IQ + (score - MIN_IQ) * eased));

      if (t < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [score, normalized]);

  const dashOffset = ARC_LENGTH * (1 - progress);

  return (
    <div className="relative flex flex-col items-center">
      <div className="relative h-[176px] w-[220px]">
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="overflow-visible"
          aria-label={`Vibe IQ score ${score}`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={tier.secondary} />
              <stop offset="100%" stopColor={tier.accent} />
            </linearGradient>
          </defs>

          <g transform={`rotate(150 ${SIZE / 2} ${SIZE / 2})`}>
            {/* Track */}
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke="rgba(148, 163, 184, 0.16)"
              strokeWidth={STROKE}
              strokeDasharray={`${ARC_LENGTH} ${CIRCUMFERENCE}`}
              strokeLinecap="round"
            />

            {/* Progress arc */}
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke={`url(#${gradientId})`}
              strokeWidth={STROKE}
              strokeDasharray={`${ARC_LENGTH} ${CIRCUMFERENCE}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              style={{
                filter: `drop-shadow(0 0 12px ${tier.glow})`,
              }}
            />
          </g>
        </svg>

        {/* Center readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pt-4">
          <span className="font-mono text-[10px] tracking-[0.22em] text-slate-400">
            VIBE IQ
          </span>
          <span
            className="font-display text-6xl font-bold leading-none tabular-nums text-white"
            style={{
              textShadow: `0 0 26px ${tier.glow}`,
            }}
          >
            {displayScore}
          </span>
          <span
            className="mt-2 rounded-full border px-2.5 py-0.5 font-mono text-[9px] font-semibold tracking-[0.16em]"
            style={{
              color: tier.accent,
              borderColor: `${tier.accent}55`,
              backgroundColor: tier.badgeBg,
            }}
          >
            {tier.label}
          </span>
        </div>
      </div>

      {/* Min / Max scale labels */}
      <div className="flex w-[190px] items-center justify-between font-mono text-[10px] text-slate-500">
        <span>{MIN_IQ}</span>
        <span>RANGE</span>
        <span>{MAX_IQ}</span>
      </div>
    </div>
  );
}
