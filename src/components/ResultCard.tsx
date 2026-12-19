"use client";

import { useState } from "react";
import { Check, Download, RotateCcw, Share2, Sparkles } from "lucide-react";
import { IqMeter } from "@/components/IqMeter";
import { renderResultCardBlob } from "@/lib/renderResultCard";
import { type ScanResult, getIqTier } from "@/lib/types";

interface ResultCardProps {
  imageSrc: string;
  result: ScanResult;
  onScanAgain: () => void;
}

export function ResultCard({
  imageSrc,
  result,
  onScanAgain,
}: ResultCardProps) {
  const tier = getIqTier(result.iq_score);
  const [isExporting, setIsExporting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2600);
  };

  const triggerDownload = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `vibeiq-${result.iq_score}-${result.scan_id.toLowerCase()}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownload = async () => {
    setIsExporting(true);
    try {
      const blob = await renderResultCardBlob(imageSrc, result);
      triggerDownload(blob);
      showToast("Card saved!");
    } catch (err) {
      console.error("Download error:", err);
      showToast("Could not export card");
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    setIsExporting(true);
    const shareText = `My VibeIQ score is ${result.iq_score} — "${result.title}"! "${result.roast_comment}"`;

    try {
      const blob = await renderResultCardBlob(imageSrc, result);
      const file = new File([blob], `vibeiq-${result.iq_score}.png`, {
        type: "image/png",
      });

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        (!navigator.canShare || navigator.canShare({ files: [file] }))
      ) {
        await navigator.share({
          title: "VibeIQ Scanner Result",
          text: shareText,
          files: [file],
        });
        showToast("Shared!");
        return;
      }

      // Fallback: download card + copy caption to clipboard
      triggerDownload(blob);
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText).catch(() => {});
        showToast("Card saved & caption copied!");
      } else {
        showToast("Card saved to share!");
      }
    } catch (err) {
      // Ignore user-cancelled share sheets
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      console.error("Share error:", err);
      showToast("Could not share card");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="animate-result-reveal flex w-full flex-col gap-4">
      {/* Shareable Result Card Preview */}
      <div
        className="relative overflow-hidden rounded-3xl border bg-[#0B1224]/95 p-5 shadow-2xl backdrop-blur-xl"
        style={{
          borderColor: `${tier.accent}55`,
          boxShadow: `0 0 42px ${tier.glow}`,
        }}
      >
        {/* Top ambient glow */}
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-48 w-64 -translate-x-1/2 rounded-full blur-3xl opacity-35"
          style={{ backgroundColor: tier.accent }}
        />

        {/* Card Header */}
        <div className="relative mb-4 flex items-center justify-between">
          <span className="font-mono text-[10px] font-semibold tracking-[0.2em] text-slate-300">
            VIBEIQ DOSSIER
          </span>
          <span
            className="rounded-md border px-2 py-0.5 font-mono text-[10px] tracking-[0.14em]"
            style={{
              borderColor: `${tier.accent}44`,
              color: tier.accent,
              backgroundColor: tier.badgeBg,
            }}
          >
            {result.scan_id}
          </span>
        </div>

        {/* Photo + Animated Meter Side-by-side on wider phones, stacked neatly */}
        <div className="relative flex flex-col items-center gap-4">
          <div
            className="relative h-44 w-44 overflow-hidden rounded-2xl border-2 bg-slate-900 shadow-lg"
            style={{
              borderColor: `${tier.accent}88`,
              boxShadow: `0 0 24px ${tier.glow}`,
            }}
          >
            <img
              src={imageSrc}
              alt="Scanned selfie"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute top-2 left-2 h-4 w-4 border-t-2 border-l-2 border-white/80" />
            <div className="pointer-events-none absolute top-2 right-2 h-4 w-4 border-t-2 border-r-2 border-white/80" />
            <div className="pointer-events-none absolute bottom-2 left-2 h-4 w-4 border-b-2 border-l-2 border-white/80" />
            <div className="pointer-events-none absolute bottom-2 right-2 h-4 w-4 border-b-2 border-r-2 border-white/80" />
          </div>

          <IqMeter score={result.iq_score} />
        </div>

        {/* Title Badge */}
        <div className="relative mt-4 flex justify-center">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-center"
            style={{
              borderColor: `${tier.accent}66`,
              background: `linear-gradient(135deg, ${tier.badgeBg}, rgba(15, 23, 42, 0.8))`,
            }}
          >
            <Sparkles className="h-4 w-4 shrink-0" style={{ color: tier.accent }} />
            <span className="font-display text-base font-bold tracking-tight text-white">
              {result.title}
            </span>
          </div>
        </div>

        {/* Hinglish Roast Comment */}
        <div className="relative mt-4 rounded-2xl border border-white/10 bg-slate-950/65 p-4 text-center">
          <p className="text-[15px] leading-relaxed font-medium text-slate-100">
            &ldquo;{result.roast_comment}&rdquo;
          </p>
        </div>
      </div>

      {/* Feedback Toast */}
      {feedback && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-200">
          <Check className="h-3.5 w-3.5" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleDownload}
          disabled={isExporting}
          className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-sky-400 px-4 text-sm font-bold text-slate-950 shadow-[0_0_20px_rgba(0,240,255,0.28)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
        >
          <Download className="h-4 w-4 stroke-[2.5]" />
          <span>{isExporting ? "Saving..." : "Download Card"}</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          disabled={isExporting}
          className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-violet-400/45 bg-violet-500/20 px-4 text-sm font-semibold text-violet-100 backdrop-blur-md transition hover:bg-violet-500/30 active:scale-[0.98] disabled:opacity-50"
        >
          <Share2 className="h-4 w-4" />
          <span>Share</span>
        </button>
      </div>

      <button
        type="button"
        onClick={onScanAgain}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/5 px-4 text-sm font-medium text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 active:scale-[0.98]"
      >
        <RotateCcw className="h-4 w-4 text-cyan-300" />
        <span>Scan Again</span>
      </button>
    </div>
  );
}
