import { loadImageElement } from "@/lib/imageUtils";
import { MAX_IQ, MIN_IQ, type ScanResult, getIqTier } from "@/lib/types";

const CARD_W = 1080;
const CARD_H = 1350;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generates a crisp 1080x1350 (4:5 social-ready) PNG Blob of the result card
 * using Canvas 2D so downloads and shares work identically on every browser.
 */
export async function renderResultCardBlob(
  imageSrc: string,
  result: ScanResult
): Promise<Blob> {
  if (typeof document !== "undefined" && "fonts" in document) {
    await document.fonts.ready.catch(() => {});
  }

  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not create export canvas.");
  }

  const tier = getIqTier(result.iq_score);
  const img = await loadImageElement(imageSrc);

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  bg.addColorStop(0, "#050914");
  bg.addColorStop(0.5, "#0B1328");
  bg.addColorStop(1, "#060913");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Top radial glow
  const glow = ctx.createRadialGradient(
    CARD_W / 2,
    180,
    40,
    CARD_W / 2,
    180,
    560
  );
  glow.addColorStop(0, `${tier.accent}35`);
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CARD_W, 760);

  // Subtle dot grid
  ctx.fillStyle = "rgba(148, 163, 184, 0.14)";
  for (let gx = 40; gx < CARD_W; gx += 40) {
    for (let gy = 40; gy < CARD_H; gy += 40) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Outer card frame
  drawRoundedRect(ctx, 48, 48, CARD_W - 96, CARD_H - 96, 48);
  ctx.fillStyle = "rgba(11, 18, 36, 0.88)";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = `${tier.accent}88`;
  ctx.stroke();

  // Header brand
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = '700 42px "Space Grotesk", sans-serif';
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText("Your IQ", 104, 134);
  const brandWidth = ctx.measureText("Your IQ").width;
  ctx.fillStyle = tier.accent;
  ctx.fillText(" Scanner", 104 + brandWidth, 134);

  // Scan ID pill
  ctx.font = '600 22px "JetBrains Mono", monospace';
  const idWidth = ctx.measureText(result.scan_id).width + 44;
  const idX = CARD_W - 104 - idWidth;
  drawRoundedRect(ctx, idX, 108, idWidth, 52, 16);
  ctx.fillStyle = tier.badgeBg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = `${tier.accent}66`;
  ctx.stroke();
  ctx.fillStyle = tier.accent;
  ctx.textAlign = "center";
  ctx.fillText(result.scan_id, idX + idWidth / 2, 135);

  // Photo frame (square)
  const photoSize = 370;
  const photoX = (CARD_W - photoSize) / 2;
  const photoY = 210;

  ctx.save();
  ctx.shadowColor = tier.glow;
  ctx.shadowBlur = 42;
  drawRoundedRect(ctx, photoX, photoY, photoSize, photoSize, 36);
  ctx.fillStyle = "#0F172A";
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, photoX, photoY, photoSize, photoSize, 36);
  ctx.clip();
  drawCoverImage(ctx, img, photoX, photoY, photoSize, photoSize);
  ctx.restore();

  drawRoundedRect(ctx, photoX, photoY, photoSize, photoSize, 36);
  ctx.lineWidth = 5;
  ctx.strokeStyle = tier.accent;
  ctx.stroke();

  // HUD corner brackets on photo
  const bLen = 28;
  const bPad = 20;
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  // TL
  ctx.moveTo(photoX + bPad, photoY + bPad + bLen);
  ctx.lineTo(photoX + bPad, photoY + bPad);
  ctx.lineTo(photoX + bPad + bLen, photoY + bPad);
  // TR
  ctx.moveTo(photoX + photoSize - bPad - bLen, photoY + bPad);
  ctx.lineTo(photoX + photoSize - bPad, photoY + bPad);
  ctx.lineTo(photoX + photoSize - bPad, photoY + bPad + bLen);
  // BL
  ctx.moveTo(photoX + bPad, photoY + photoSize - bPad - bLen);
  ctx.lineTo(photoX + bPad, photoY + photoSize - bPad);
  ctx.lineTo(photoX + bPad + bLen, photoY + photoSize - bPad);
  // BR
  ctx.moveTo(photoX + photoSize - bPad - bLen, photoY + photoSize - bPad);
  ctx.lineTo(photoX + photoSize - bPad, photoY + photoSize - bPad);
  ctx.lineTo(photoX + photoSize - bPad, photoY + photoSize - bPad - bLen);
  ctx.stroke();

  // Arc IQ Meter
  const meterCX = CARD_W / 2;
  const meterCY = 770;
  const meterR = 132;
  const startAngle = (150 * Math.PI) / 180;
  const sweep = (240 * Math.PI) / 180;
  const normalized = Math.max(
    0,
    Math.min(1, (result.iq_score - MIN_IQ) / (MAX_IQ - MIN_IQ))
  );

  // Track
  ctx.beginPath();
  ctx.arc(meterCX, meterCY, meterR, startAngle, startAngle + sweep);
  ctx.lineWidth = 22;
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
  ctx.stroke();

  // Progress arc
  const arcGrad = ctx.createLinearGradient(
    meterCX - meterR,
    meterCY,
    meterCX + meterR,
    meterCY
  );
  arcGrad.addColorStop(0, tier.secondary);
  arcGrad.addColorStop(1, tier.accent);

  ctx.save();
  ctx.shadowColor = tier.glow;
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.arc(
    meterCX,
    meterCY,
    meterR,
    startAngle,
    startAngle + sweep * normalized
  );
  ctx.lineWidth = 22;
  ctx.lineCap = "round";
  ctx.strokeStyle = arcGrad;
  ctx.stroke();
  ctx.restore();

  // Score text
  ctx.textAlign = "center";
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillStyle = "#94A3B8";
  ctx.fillText("VIBE IQ", meterCX, meterCY - 58);

  ctx.save();
  ctx.shadowColor = tier.glow;
  ctx.shadowBlur = 32;
  ctx.font = '700 108px "Space Grotesk", sans-serif';
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(String(result.iq_score), meterCX, meterCY + 8);
  ctx.restore();

  // Tier label pill inside arc
  ctx.font = '700 18px "JetBrains Mono", monospace';
  const tierW = ctx.measureText(tier.label).width + 36;
  drawRoundedRect(ctx, meterCX - tierW / 2, meterCY + 66, tierW, 38, 19);
  ctx.fillStyle = tier.badgeBg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = `${tier.accent}77`;
  ctx.stroke();
  ctx.fillStyle = tier.accent;
  ctx.fillText(tier.label, meterCX, meterCY + 85);

  // Title Badge
  ctx.font = '700 40px "Space Grotesk", sans-serif';
  const titleLines = wrapText(ctx, result.title, CARD_W - 260);
  const titleText = titleLines.slice(0, 2).join(" ");
  const titleW = Math.min(CARD_W - 180, ctx.measureText(titleText).width + 88);
  const titleY = 930;

  drawRoundedRect(ctx, CARD_W / 2 - titleW / 2, titleY, titleW, 78, 39);
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = `${tier.accent}88`;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(titleText, CARD_W / 2, titleY + 40, CARD_W - 220);

  // Hinglish Roast Comment Card
  const commentX = 104;
  const commentY = 1042;
  const commentW = CARD_W - 208;
  const commentH = 166;
  drawRoundedRect(ctx, commentX, commentY, commentW, commentH, 28);
  ctx.fillStyle = "rgba(2, 6, 23, 0.65)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.stroke();

  ctx.font = '500 30px "Inter", sans-serif';
  ctx.fillStyle = "#F1F5F9";
  const quote = `"${result.roast_comment}"`;
  const lines = wrapText(ctx, quote, commentW - 76).slice(0, 3);
  const lineHeight = 42;
  const startTextY =
    commentY + commentH / 2 - ((lines.length - 1) * lineHeight) / 2;

  lines.forEach((line, i) => {
    ctx.fillText(line, CARD_W / 2, startTextY + i * lineHeight);
  });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Canvas failed to encode PNG."));
      },
      "image/png",
      1
    );
  });
}
