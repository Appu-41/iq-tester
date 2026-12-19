import { GoogleGenAI, Type } from "@google/genai";
import { NextResponse } from "next/server";
import {
  ALLOWED_MIME_TYPES,
  type AllowedMimeType,
  MAX_IMAGE_BYTES,
  MAX_IQ,
  MIN_IQ,
  type ScanErrorResponse,
  type ScanResult,
  clampIqScore,
  generateScanId,
} from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 30;

const DEFAULT_MODEL = "gemini-3.5-flash-lite";

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    iq_score: {
      type: Type.INTEGER,
      description:
        "A wild, comedic IQ score anywhere between 75 and 185 — swing boldly to extremes for comedic effect rather than hovering around 110-120.",
    },
    title: {
      type: Type.STRING,
      description:
        "A funny, slightly savage 2-5 word Hinglish/English title like 'WiFi Password Bhoolne Wala Genius', 'Overconfidence Ki Dukaan', 'Pending Assignments Ka King', or '2G Speed Brain'.",
    },
    roast_comment: {
      type: Type.STRING,
      description:
        "1-2 sharp, hilarious, desi friend-group style roast sentences in Hinglish/Hindi reacting directly to their expression, pose, lighting, background, hair, and overall vibe. Never polite or wholesome — pure playful comedy without slurs, hate speech, or sensitive attacks.",
    },
  },
  required: ["iq_score", "title", "roast_comment"],
};

function parseDataUrl(
  dataUrl: string
): { mimeType: AllowedMimeType; base64Data: string; byteLength: number } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;

  const mime = match[1].toLowerCase();
  if (!ALLOWED_MIME_TYPES.includes(mime as AllowedMimeType)) {
    return null;
  }

  const base64Data = match[2];
  const padding = base64Data.endsWith("==")
    ? 2
    : base64Data.endsWith("=")
      ? 1
      : 0;
  const byteLength = Math.floor((base64Data.length * 3) / 4) - padding;

  return {
    mimeType: mime as AllowedMimeType,
    base64Data,
    byteLength,
  };
}

const ROAST_PERSONAS = [
  "a sarcastic college backbencher friend roasting their buddy in the group chat",
  "a chronically disappointed Indian mom judging life choices in one glance",
  "an unfiltered Indian stand-up comedian doing brutal crowd work on the front row",
  "an overly dramatic 90s Bollywood narrator announcing a tragic plot twist",
  "a ruthless corporate HR interviewer silently rejecting a resume",
  "a dramatic street-side astrology baba reading catastrophic planetary vibes",
  "a strict IIT/JEE coaching teacher catching a student daydreaming in class",
] as const;

function buildPrompt(): string {
  // Wide bands across 75-185 so scores swing boldly instead of clustering near 110-120
  const bands = [
    [75, 89],
    [90, 105],
    [135, 158],
    [159, 185],
  ];
  const [low, high] = bands[Math.floor(Math.random() * bands.length)];
  const persona =
    ROAST_PERSONAS[Math.floor(Math.random() * ROAST_PERSONAS.length)];
  const seed = Math.floor(Math.random() * 10000);

  return [
    `You are VibeIQ Scanner adopting this exact persona: ${persona}.`,
    "Inspect the photo closely: facial expression, pose, lighting, background clutter/vibe, hair, and overall energy (or whatever object/scene is shown if there's no face).",
    "Rules:",
    "- NEVER give polite, sweet, or wholesome compliments. Do NOT sugarcoat.",
    "- Deliver a sharp, hilarious, desi friend-group style roast in Hinglish/Hindi (Roman script) that feels specific to what you actually see in the photo.",
    "- Keep it playful comedy: NO slurs, hate speech, body-shaming, or sensitive/protected-trait attacks.",
    "Return a JSON object with:",
    `- iq_score: an integer between ${MIN_IQ} and ${MAX_IQ}. For comedic unpredictability (seed #${seed}), swing boldly into the ${low}-${high} zone (either brutally low or sarcastically sky-high for the bit).`,
    "- title: a funny, slightly savage 2-5 word Hinglish/English title (examples: 'WiFi Password Bhoolne Wala Genius', 'Overconfidence Ki Dukaan', 'Pending Assignments Ka King', 'Ctrl+Alt+Del Candidate'). Invent a fresh one every time!",
    "- roast_comment: 1-2 punchy, memorable Hinglish/Hindi roast sentences in the chosen persona's voice.",
  ].join("\n");
}

function extractJsonObject(raw: string): string {
  const withoutFences = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const start = withoutFences.indexOf("{");
  const end = withoutFences.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    return withoutFences.slice(start, end + 1);
  }
  return withoutFences;
}

function errorResponse(
  message: string,
  status: number,
  code: ScanErrorResponse["code"]
) {
  return NextResponse.json<ScanErrorResponse>(
    { error: message, code },
    { status }
  );
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return errorResponse(
      "GEMINI_API_KEY is not configured yet. Add it to .env.local (or Vercel Environment Variables) and restart the server.",
      500,
      "MISSING_API_KEY"
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Invalid JSON request body.", 400, "INVALID_IMAGE");
  }

  const image =
    typeof body === "object" && body !== null && "image" in body
      ? (body as { image: unknown }).image
      : null;

  if (typeof image !== "string" || !image.trim()) {
    return errorResponse(
      "Missing image data. Please capture or upload a photo.",
      400,
      "INVALID_IMAGE"
    );
  }

  const parsed = parseDataUrl(image.trim());
  if (!parsed) {
    return errorResponse(
      "Unsupported image format. Please use JPG, PNG, or WebP.",
      400,
      "INVALID_IMAGE"
    );
  }

  if (parsed.byteLength > MAX_IMAGE_BYTES) {
    return errorResponse(
      "Image is too large (max 4 MB). Please try a smaller photo.",
      413,
      "PAYLOAD_TOO_LARGE"
    );
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const apiStartMs = performance.now();

  try {
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          inlineData: {
            mimeType: parsed.mimeType,
            data: parsed.base64Data,
          },
        },
        buildPrompt(),
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
        temperature: 1.15,
        maxOutputTokens: 600,
      },
    });

    const elapsedMs = Math.round(performance.now() - apiStartMs);
    console.log(`[/api/scan] model=${model} duration=${elapsedMs}ms`);

    const rawText = response.text?.trim();
    if (!rawText) {
      return errorResponse(
        "The vibe scanner blinked and got an empty response. Try again!",
        502,
        "API_ERROR"
      );
    }

    let data: { iq_score?: unknown; title?: unknown; roast_comment?: unknown };
    try {
      const jsonText = extractJsonObject(rawText);
      data = JSON.parse(jsonText);
    } catch (parseErr) {
      console.error(
        "[/api/scan] Failed to parse model JSON. Raw response:",
        rawText,
        parseErr
      );
      return errorResponse(
        "Scanner returned garbled telemetry. Hit Retry for a fresh scan!",
        502,
        "API_ERROR"
      );
    }

    const iqScore = clampIqScore(Number(data.iq_score));
    const title =
      typeof data.title === "string" && data.title.trim()
        ? data.title.trim().slice(0, 60)
        : "Certified Vibe Legend";
    const roastComment =
      typeof data.roast_comment === "string" && data.roast_comment.trim()
        ? data.roast_comment.trim().slice(0, 320)
        : "Itna intense look ki NASA bhi confused hai — full brainwave mystery mode activated!";

    const result: ScanResult = {
      iq_score: iqScore,
      title,
      roast_comment: roastComment,
      scan_id: generateScanId(),
      scanned_at: new Date().toISOString(),
    };

    return NextResponse.json<ScanResult>(result, { status: 200 });
  } catch (err) {
    console.error("[/api/scan] Gemini API error:", err);

    const statusLike =
      typeof err === "object" && err !== null && "status" in err
        ? Number((err as { status?: unknown }).status)
        : undefined;

    if (statusLike === 429) {
      return errorResponse(
        "Too many vibes scanned at once! Wait a few seconds and try again.",
        429,
        "API_ERROR"
      );
    }

    if (statusLike === 401 || statusLike === 403) {
      return errorResponse(
        "Invalid or unauthorized GEMINI_API_KEY. Please check your API key configuration.",
        500,
        "MISSING_API_KEY"
      );
    }

    return errorResponse(
      "Could not analyze the vibe right now. Please try again in a moment.",
      502,
      "API_ERROR"
    );
  }
}
