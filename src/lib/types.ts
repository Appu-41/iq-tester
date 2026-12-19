export const MIN_IQ = 75;
export const MAX_IQ = 185;
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB safety cap (Vercel serverless limit is 4.5 MB)
export const MIN_SCAN_DURATION_MS = 850;

export const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

export interface ScanResult {
  iq_score: number;
  title: string;
  roast_comment: string;
  scan_id: string;
  scanned_at: string;
}

export interface ScanErrorResponse {
  error: string;
  code?: "MISSING_API_KEY" | "INVALID_IMAGE" | "PAYLOAD_TOO_LARGE" | "API_ERROR";
}

export interface IqTier {
  label: string;
  accent: string;
  secondary: string;
  glow: string;
  badgeBg: string;
}

export function getIqTier(score: number): IqTier {
  if (score >= 160) {
    return {
      label: "GALAXY BRAIN",
      accent: "#00F0FF",
      secondary: "#A855F7",
      glow: "rgba(0, 240, 255, 0.45)",
      badgeBg: "rgba(0, 240, 255, 0.14)",
    };
  }
  if (score >= 135) {
    return {
      label: "BIG BRAIN ENERGY",
      accent: "#38BDF8",
      secondary: "#22D3EE",
      glow: "rgba(56, 189, 248, 0.4)",
      badgeBg: "rgba(56, 189, 248, 0.14)",
    };
  }
  if (score >= 110) {
    return {
      label: "MAIN CHARACTER VIBE",
      accent: "#A855F7",
      secondary: "#EC4899",
      glow: "rgba(168, 85, 247, 0.42)",
      badgeBg: "rgba(168, 85, 247, 0.16)",
    };
  }
  if (score >= 92) {
    return {
      label: "CHILL OVERTHINKER",
      accent: "#F59E0B",
      secondary: "#FACC15",
      glow: "rgba(245, 158, 11, 0.4)",
      badgeBg: "rgba(245, 158, 11, 0.15)",
    };
  }
  return {
    label: "PURE VIBES ONLY",
    accent: "#FB7185",
    secondary: "#F43F5E",
    glow: "rgba(251, 113, 133, 0.4)",
    badgeBg: "rgba(251, 113, 133, 0.15)",
  };
}

export function clampIqScore(value: number): number {
  if (!Number.isFinite(value)) {
    return Math.floor(Math.random() * (MAX_IQ - MIN_IQ + 1)) + MIN_IQ;
  }
  return Math.max(MIN_IQ, Math.min(MAX_IQ, Math.round(value)));
}

export function generateScanId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "VQ-";
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}
