# VibeIQ Scanner

A fun, mobile-friendly entertainment web app that captures a selfie (or uploaded photo), plays a sci-fi scanning animation, sends the snapshot to a serverless **Gemini API** endpoint, and generates a shareable/downloadable result card with an animated IQ meter, title badge, and witty **Hinglish** roast.

> **Disclaimer:** Just for fun! Not a real IQ test.

## Tech Stack

- **Next.js (App Router)** + TypeScript
- **Tailwind CSS** v4
- **Google Gen AI SDK (`@google/genai`)** with structured JSON output
- **HTML5 WebRTC Camera** (`getUserMedia`) + Photo Upload fallback
- **HTML5 Canvas 2D** PNG card generator (`1080×1350`) + Web Share API

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.example` and add your Gemini API key:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   GEMINI_API_KEY=your_actual_gemini_api_key
   # Optional: override the model (defaults to gemini-3.8-flash)
   # GEMINI_MODEL=gemini-3.8-flash
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000`.

> Note: On mobile devices, browsers require **HTTPS** (or `localhost`) for live WebRTC camera access. The photo upload fallback works everywhere.

## Deploying to Vercel

1. Push this repo to GitHub/GitLab/Bitbucket (or run `vercel` from the CLI).
2. Import the project in [Vercel](https://vercel.com/).
3. Under **Project Settings → Environment Variables**, add:
   - `GEMINI_API_KEY` — your Google AI Studio API key
   - `GEMINI_MODEL` *(optional)* — defaults to `gemini-3.8-flash`
4. Deploy! Next.js App Router automatically deploys `/api/scan` as a serverless function.

## Project Structure

- `src/app/page.tsx` — Main scanner state machine (`camera` → `scanning` → `result` / `error`)
- `src/app/api/scan/route.ts` — Serverless `POST /api/scan` endpoint calling Gemini with structured JSON output
- `src/components/CameraStage.tsx` — Live WebRTC preview, front/back switch, upload fallback, capture button
- `src/components/ScanOverlay.tsx` — Sci-fi laser sweep, reticle, and telemetry animation
- `src/components/IqMeter.tsx` — Animated SVG arc IQ gauge with count-up readout
- `src/components/ResultCard.tsx` — Shareable result card UI with Download PNG, Share, and Scan Again
- `src/lib/renderResultCard.ts` — High-res `1080×1350` Canvas 2D card exporter
- `src/lib/imageUtils.ts` — Client-side image resizing/compression (`<= 800px` JPEG)
