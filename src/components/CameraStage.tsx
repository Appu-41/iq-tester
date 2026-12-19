"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  RefreshCw,
  Scan,
  SwitchCamera,
  Upload,
} from "lucide-react";
import { captureVideoFrame, compressImageFile } from "@/lib/imageUtils";

type FacingMode = "user" | "environment";

interface CameraStageProps {
  onCapture: (dataUrl: string) => void;
  onError?: (message: string) => void;
}

export function CameraStage({ onCapture, onError }: CameraStageProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<FacingMode>("user");
  const [cameraState, setCameraState] = useState<
    "starting" | "ready" | "unavailable"
  >("starting");
  const [cameraMessage, setCameraMessage] = useState<string>("");
  const [isProcessingUpload, setIsProcessingUpload] = useState(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: FacingMode) => {
      stopStream();
      setCameraState("starting");
      setCameraMessage("");

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setCameraState("unavailable");
        setCameraMessage(
          "Live camera isn't supported in this browser or context. Upload a photo instead!"
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 720 },
            height: { ideal: 960 },
          },
          audio: false,
        });

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {
            // Autoplay fallback handled by muted + playsInline
          });
        }

        setCameraState("ready");
      } catch (err) {
        stopStream();
        setCameraState("unavailable");

        const name =
          err instanceof DOMException ? err.name : "CameraAccessError";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setCameraMessage(
            "Camera access was blocked. Allow camera permission or upload a photo below!"
          );
        } else if (
          name === "NotFoundError" ||
          name === "DevicesNotFoundError"
        ) {
          setCameraMessage(
            "No camera detected on this device. Upload a photo from your gallery instead!"
          );
        } else {
          setCameraMessage(
            "Couldn't start the live camera right now. You can retry or upload a photo!"
          );
        }
      }
    },
    [stopStream]
  );

  useEffect(() => {
    startCamera(facingMode);
    return () => {
      stopStream();
    };
  }, [facingMode, startCamera, stopStream]);

  const handleToggleCamera = () => {
    setFacingMode((prev) => (prev === "user" ? "environment" : "user"));
  };

  const handleCaptureClick = () => {
    if (!videoRef.current || cameraState !== "ready") return;
    try {
      const snapshot = captureVideoFrame(videoRef.current, facingMode === "user");
      stopStream();
      onCapture(snapshot);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not capture snapshot.";
      onError?.(msg);
    }
  };

  const handleUploadChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    // Reset input so re-selecting the same photo still triggers onChange
    event.target.value = "";
    if (!file) return;

    setIsProcessingUpload(true);
    try {
      const compressed = await compressImageFile(file);
      stopStream();
      onCapture(compressed);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not process that image.";
      onError?.(msg);
    } finally {
      setIsProcessingUpload(false);
    }
  };

  return (
    <div className="flex w-full flex-col gap-4">
      {/* Hidden file input for photo upload fallback */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleUploadChange}
        className="hidden"
        aria-label="Upload photo"
      />

      {/* Viewfinder */}
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-3xl border border-cyan-400/30 bg-slate-950/90 shadow-[0_0_36px_rgba(0,240,255,0.12)]">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={`h-full w-full object-cover transition-opacity duration-300 ${
            cameraState === "ready" ? "opacity-100" : "opacity-0"
          } ${facingMode === "user" ? "-scale-x-100" : ""}`}
        />

        {/* HUD corners */}
        <div className="pointer-events-none absolute top-4 left-4 h-7 w-7 rounded-tl-lg border-t-2 border-l-2 border-cyan-400/70" />
        <div className="pointer-events-none absolute top-4 right-4 h-7 w-7 rounded-tr-lg border-t-2 border-r-2 border-cyan-400/70" />
        <div className="pointer-events-none absolute bottom-4 left-4 h-7 w-7 rounded-bl-lg border-b-2 border-l-2 border-cyan-400/70" />
        <div className="pointer-events-none absolute bottom-4 right-4 h-7 w-7 rounded-br-lg border-b-2 border-r-2 border-cyan-400/70" />

        {/* Subtle framing guide when live */}
        {cameraState === "ready" && (
          <>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/25" />
            <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center">
              <span className="rounded-full border border-white/15 bg-slate-950/65 px-3 py-1 font-mono text-[10px] tracking-[0.14em] text-slate-200 backdrop-blur-md">
                {facingMode === "user" ? "FRONT CAM" : "REAR CAM"} · STRIKE A
                POSE
              </span>
            </div>
          </>
        )}

        {/* Loading state */}
        {cameraState === "starting" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-400/10">
              <Camera className="h-7 w-7 animate-pulse text-cyan-300" />
            </div>
            <p className="font-mono text-xs tracking-[0.14em] text-cyan-200">
              INITIALIZING CAMERA...
            </p>
          </div>
        )}

        {/* Unavailable / permission denied fallback */}
        {cameraState === "unavailable" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-7 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-400/35 bg-violet-500/10 shadow-[0_0_24px_rgba(168,85,247,0.2)]">
              <CameraOff className="h-8 w-8 text-violet-300" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-semibold text-white">
                No Live Camera Needed
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                {cameraMessage}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessingUpload}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-[0_0_22px_rgba(0,240,255,0.3)] transition hover:brightness-110 active:scale-[0.98]"
              >
                <Upload className="h-4 w-4" />
                {isProcessingUpload ? "Loading..." : "Upload Photo"}
              </button>
              <button
                type="button"
                onClick={() => startCamera(facingMode)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10 active:scale-[0.98]"
              >
                <RefreshCw className="h-4 w-4" />
                Retry Cam
              </button>
            </div>
          </div>
        )}

        {/* Quick top-right front/back switch button when camera is active */}
        {cameraState === "ready" && (
          <button
            type="button"
            onClick={handleToggleCamera}
            aria-label="Switch camera"
            title="Switch front/back camera"
            className="absolute top-3.5 right-3.5 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-slate-950/65 text-white backdrop-blur-md transition hover:border-cyan-300/60 hover:text-cyan-200 active:scale-95"
          >
            <SwitchCamera className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Primary Action Controls */}
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={
            cameraState === "ready"
              ? handleCaptureClick
              : () => fileInputRef.current?.click()
          }
          disabled={cameraState === "starting" || isProcessingUpload}
          className="group relative flex min-h-[56px] w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-violet-500 px-6 py-3.5 font-display text-lg font-bold tracking-wide text-slate-950 shadow-[0_0_28px_rgba(0,240,255,0.35)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {cameraState === "ready" ? (
            <>
              <Scan className="h-5 w-5 stroke-[2.5]" />
              <span>Scan My IQ</span>
            </>
          ) : (
            <>
              <Upload className="h-5 w-5 stroke-[2.5]" />
              <span>
                {isProcessingUpload ? "Preparing Photo..." : "Upload & Scan IQ"}
              </span>
            </>
          )}
        </button>

        {/* Secondary controls row */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleToggleCamera}
            disabled={cameraState === "starting"}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 text-sm font-medium text-slate-200 backdrop-blur-md transition hover:border-cyan-400/40 hover:bg-white/10 active:scale-[0.98] disabled:opacity-45"
          >
            <SwitchCamera className="h-4 w-4 text-cyan-300" />
            <span>{facingMode === "user" ? "Back Cam" : "Front Cam"}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isProcessingUpload}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 text-sm font-medium text-slate-200 backdrop-blur-md transition hover:border-violet-400/40 hover:bg-white/10 active:scale-[0.98] disabled:opacity-45"
          >
            <Upload className="h-4 w-4 text-violet-300" />
            <span>{isProcessingUpload ? "Loading..." : "Upload Photo"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
