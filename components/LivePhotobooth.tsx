"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Copy,
  Check,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Wifi,
  WifiOff,
  AlertCircle,
} from "lucide-react";
import { createHostPeer, joinPeer, PeerSignalMessage, PhotoEffectId } from "@/lib/peer";
import { PHOTO_EFFECTS, getEffectConfig } from "@/lib/effects";
import PhotoStrip from "./PhotoStrip";

interface LivePhotoboothProps {
  roomCode: string;
  role: "host" | "guest";
}

const TOTAL_SHOTS = 4;

export default function LivePhotobooth({ roomCode, role }: LivePhotoboothProps) {
  const router = useRouter();

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerControllerRef = useRef<{
    send: (msg: PeerSignalMessage) => void;
    destroy: () => void;
  } | null>(null);

  const [cameraError, setCameraError] = useState<string>("");
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [peerError, setPeerError] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);
  const [retryTrigger, setRetryTrigger] = useState<number>(0);

  // Efek live filter yang sinkron di kedua layar!
  const [activeEffect, setActiveEffect] = useState<PhotoEffectId>("natural");

  const [isSessionRunning, setIsSessionRunning] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flashActive, setFlashActive] = useState<boolean>(false);
  const [statusBanner, setStatusBanner] = useState<string>("");

  const [myPhotos, setMyPhotos] = useState<string[]>([]);
  const [partnerPhotos, setPartnerPhotos] = useState<string[]>([]);

  const myPhotosRef = useRef<string[]>([]);
  const partnerPhotosRef = useRef<string[]>([]);
  myPhotosRef.current = myPhotos;
  partnerPhotosRef.current = partnerPhotos;

  // Simpan gambar mentah berkualitas baik (360x360) agar efek bisa diganti bebas saat live maupun saat cetak!
  const captureLocalPhoto = useCallback((): string | null => {
    const video = localVideoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return null;

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const side = Math.min(vw, vh);
    const sx = (vw - side) / 2;
    const sy = (vh - side) / 2;

    const targetSize = 360;
    const canvas = document.createElement("canvas");
    canvas.width = targetSize;
    canvas.height = targetSize;

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.translate(targetSize, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, sx, sy, side, side, 0, 0, targetSize, targetSize);

    return canvas.toDataURL("image/jpeg", 0.72);
  }, []);

  const runSingleCountdownAndCapture = useCallback(
    (shotIndex: number) => {
      setIsSessionRunning(true);
      let counter = 3;
      setCountdown(counter);

      const interval = setInterval(() => {
        counter -= 1;
        if (counter > 0) {
          setCountdown(counter);
        } else {
          clearInterval(interval);
          setCountdown(null);

          setFlashActive(true);
          setTimeout(() => setFlashActive(false), 450);

          const jpegBase64 = captureLocalPhoto();
          if (jpegBase64) {
            setMyPhotos((prev) => {
              const updated = [...prev];
              updated[shotIndex] = jpegBase64;
              return updated;
            });

            peerControllerRef.current?.send({
              type: "photo",
              index: shotIndex,
              image: jpegBase64,
            });
          }

          const currentDone = shotIndex + 1;
          setStatusBanner(`Photo ${currentDone}/4 done`);

          if (currentDone < TOTAL_SHOTS) {
            setTimeout(() => {
              runSingleCountdownAndCapture(currentDone);
            }, 1300);
          } else {
            setIsSessionRunning(false);
          }
        }
      }, 1000);
    },
    [captureLocalPhoto]
  );

  useEffect(() => {
    let cancelled = false;

    async function initCameraAndPeer() {
      setCameraError("");
      setPeerError("");
      setIsConnected(false);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 720 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }

        const callbacks = {
          onConnected: () => {
            if (cancelled) return;
            setIsConnected(true);
            setPeerError("");
          },
          onDisconnected: () => {
            if (cancelled) return;
            setIsConnected(false);
            setPeerError(`Bestie lu belum masuk, suruh dia masukin code ini: ${roomCode}`);
          },
          onRemoteStream: (remoteStream: MediaStream) => {
            if (cancelled) return;
            setIsConnected(true);
            setPeerError("");
            if (remoteVideoRef.current) {
              remoteVideoRef.current.srcObject = remoteStream;
            }
          },
          onData: (msg: PeerSignalMessage) => {
            if (cancelled) return;

            if (msg.type === "start") {
              setMyPhotos([]);
              setPartnerPhotos([]);
              setStatusBanner("");
              runSingleCountdownAndCapture(0);
            } else if (msg.type === "photo") {
              setPartnerPhotos((prev) => {
                const updated = [...prev];
                updated[msg.index] = msg.image;
                return updated;
              });
            } else if (msg.type === "effect") {
              setActiveEffect(msg.effect);
            } else if (msg.type === "retake") {
              setMyPhotos((prev) => prev.slice(0, -1));
              setPartnerPhotos((prev) => prev.slice(0, -1));
              const nextIndex = Math.max(0, myPhotosRef.current.length - 1);
              setStatusBanner(`Retaking Photo ${nextIndex + 1}/4...`);
              setTimeout(() => {
                runSingleCountdownAndCapture(nextIndex);
              }, 700);
            } else if (msg.type === "reset") {
              setMyPhotos([]);
              setPartnerPhotos([]);
              setStatusBanner("");
              setIsSessionRunning(false);
              setCountdown(null);
            }
          },
          onError: (errMsg: string) => {
            if (cancelled) return;
            setPeerError(errMsg);
          },
        };

        const controller =
          role === "host"
            ? await createHostPeer(roomCode, stream, callbacks)
            : await joinPeer(roomCode, stream, callbacks);

        if (cancelled) {
          controller.destroy();
          return;
        }

        peerControllerRef.current = controller;
      } catch {
        if (!cancelled) {
          setCameraError("Please allow camera");
        }
      }
    }

    initCameraAndPeer();

    return () => {
      cancelled = true;
      peerControllerRef.current?.destroy();
      peerControllerRef.current = null;
      localStreamRef.current?.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    };
  }, [roomCode, role, retryTrigger, runSingleCountdownAndCapture]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleSelectLiveEffect = (effectId: PhotoEffectId) => {
    setActiveEffect(effectId);
    peerControllerRef.current?.send({ type: "effect", effect: effectId });
  };

  const handleStartPhotobooth = () => {
    if (!isConnected || isSessionRunning) return;
    setMyPhotos([]);
    setPartnerPhotos([]);
    setStatusBanner("");
    peerControllerRef.current?.send({ type: "start" });
    runSingleCountdownAndCapture(0);
  };

  const handleRetakeLast = () => {
    if (!isConnected || isSessionRunning || myPhotos.length === 0) return;
    const nextIndex = myPhotos.length - 1;
    setMyPhotos((prev) => prev.slice(0, -1));
    setPartnerPhotos((prev) => prev.slice(0, -1));
    setStatusBanner(`Retaking Photo ${nextIndex + 1}/4...`);

    peerControllerRef.current?.send({ type: "retake" });
    setTimeout(() => {
      runSingleCountdownAndCapture(nextIndex);
    }, 700);
  };

  const handleTakeAgainFromResult = () => {
    setMyPhotos([]);
    setPartnerPhotos([]);
    setStatusBanner("");
    setIsSessionRunning(false);
    setCountdown(null);
    peerControllerRef.current?.send({ type: "reset" });
  };

  const handleCreateNewRoom = () => {
    peerControllerRef.current?.destroy();
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    router.push("/");
  };

  const isAll8PhotosDone =
    myPhotos.filter(Boolean).length === TOTAL_SHOTS &&
    partnerPhotos.filter(Boolean).length === TOTAL_SHOTS;

  const currentEffectObj = getEffectConfig(activeEffect);

  if (cameraError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="vintage-card rounded-3xl p-7 max-w-sm w-full text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-red-100 border-2 border-darkCocoa flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-2xl font-mono font-black text-darkCocoa">{cameraError}</h2>
          <p className="text-sm text-darkCocoa/80">
            Izinkan akses kamera di browser kamu untuk mulai live photobooth bareng bestie.
          </p>
          <button
            onClick={() => setRetryTrigger((n) => n + 1)}
            className="w-full vintage-btn bg-pastelPink font-black py-3 rounded-xl flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  if (isAll8PhotosDone) {
    return (
      <PhotoStrip
        myPhotos={myPhotos}
        partnerPhotos={partnerPhotos}
        role={role}
        initialEffect={activeEffect}
        onTakeAgain={handleTakeAgainFromResult}
        onCreateNewRoom={handleCreateNewRoom}
      />
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col justify-between p-2.5 sm:p-5 max-w-4xl mx-auto relative">
      {flashActive && (
        <div className="fixed inset-0 bg-white z-50 pointer-events-none animate-flash" />
      )}

      <header className="vintage-card rounded-2xl px-3.5 py-2.5 sm:px-5 sm:py-3 flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <span className="font-mono font-black text-sm sm:text-base tracking-tight">
            OTHER HALF
          </span>
          <span className="text-xs font-mono bg-pastelPink px-2.5 py-0.5 rounded-full border border-darkCocoa font-bold">
            #{roomCode}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isConnected ? (
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold bg-green-100 text-green-900 border border-darkCocoa px-3 py-1 rounded-full">
              <Wifi className="w-3.5 h-3.5 text-green-700" />
              Connected! Ready!
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold bg-amber-100 text-amber-900 border border-darkCocoa px-3 py-1 rounded-full">
              <WifiOff className="w-3.5 h-3.5 text-amber-700 animate-pulse" />
              Waiting for your bestie...
            </span>
          )}

          {!isConnected && (
            <button
              onClick={handleCopyCode}
              className="vintage-btn bg-pastelPink text-darkCocoa text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Copied" : "Copy Code"}
            </button>
          )}
        </div>
      </header>

      {peerError && !isConnected && (
        <div className="mb-2.5 bg-red-50 border-2 border-darkCocoa rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 shadow-[3px_3px_0px_#3D2B2E]">
          <p className="text-xs sm:text-sm font-bold text-red-700">
            Bestie lu belum masuk, suruh dia masukin code ini:{" "}
            <span className="font-mono underline">{roomCode}</span>
          </p>
          <button
            onClick={() => setRetryTrigger((n) => n + 1)}
            className="vintage-btn bg-white text-darkCocoa text-xs font-black px-3 py-1.5 rounded-xl flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* SPLIT SCREEN KAMERA KOTAK (1:1 SQUARE) DENGAN LIVE FILTER */}
      <div className="relative my-auto grid grid-cols-2 gap-2.5 sm:gap-5 items-center">
        {/* KIRI: KAMERA SAYA */}
        <div className="relative aspect-square w-full bg-darkCocoa rounded-2xl sm:rounded-3xl border-[3px] border-darkCocoa shadow-[5px_5px_0px_#3D2B2E] overflow-hidden flex items-center justify-center">
          <div className="absolute top-2.5 left-2.5 z-10 bg-cream/95 border-2 border-darkCocoa px-3 py-0.5 rounded-full shadow-[2px_2px_0px_#3D2B2E]">
            <span className="font-mono font-black text-xs sm:text-sm tracking-wider">YOU</span>
          </div>

          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            style={{ filter: currentEffectObj.cssFilter }}
            className="w-full h-full object-cover mirror-video transition-all duration-200"
          />

          {currentEffectObj.tintOverlay && (
            <div
              style={{ backgroundColor: currentEffectObj.tintOverlay }}
              className="absolute inset-0 pointer-events-none"
            />
          )}
        </div>

        {/* KANAN: KAMERA PASANGAN */}
        <div className="relative aspect-square w-full bg-darkCocoa rounded-2xl sm:rounded-3xl border-[3px] border-darkCocoa shadow-[5px_5px_0px_#3D2B2E] overflow-hidden flex items-center justify-center">
          <div className="absolute top-2.5 right-2.5 z-10 bg-pastelPink/95 border-2 border-darkCocoa px-3 py-0.5 rounded-full shadow-[2px_2px_0px_#3D2B2E]">
            <span className="font-mono font-black text-xs sm:text-sm tracking-wider">
              YOUR BESTIE
            </span>
          </div>

          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            style={{ filter: currentEffectObj.cssFilter }}
            className="w-full h-full object-cover mirror-video transition-all duration-200"
          />

          {currentEffectObj.tintOverlay && (
            <div
              style={{ backgroundColor: currentEffectObj.tintOverlay }}
              className="absolute inset-0 pointer-events-none"
            />
          )}

          {!isConnected && (
            <div className="absolute inset-0 bg-darkCocoa/85 flex flex-col items-center justify-center p-4 text-center text-cream">
              <Camera className="w-8 h-8 text-pastelPink mb-2 animate-bounce" />
              <p className="font-mono font-bold text-xs sm:text-sm">Waiting for your bestie...</p>
              <p className="font-mono text-base sm:text-xl font-black text-pastelPink mt-1 tracking-widest">
                {roomCode}
              </p>
            </div>
          )}
        </div>

        {/* COUNTDOWN BESAR SINKRON DI TENGAH */}
        {countdown !== null && (
          <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
            <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-pastelPink/95 border-4 border-darkCocoa shadow-[6px_6px_0px_#3D2B2E] flex items-center justify-center animate-bounce">
              <span className="font-mono font-black text-5xl sm:text-6xl text-darkCocoa">
                {countdown}
              </span>
            </div>
          </div>
        )}

        {/* BANNER PROGRESS */}
        {statusBanner && countdown === null && (
          <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 z-20 bg-cream border-2 border-darkCocoa px-4 py-1 rounded-full shadow-[3px_3px_0px_#3D2B2E]">
            <span className="font-mono font-black text-xs sm:text-sm text-darkCocoa">
              {statusBanner}
            </span>
          </div>
        )}
      </div>

      {/* PANEL FILTER LIVE + PREVIEW + TOMBOL START */}
      <footer className="mt-3.5 vintage-card rounded-2xl p-3 sm:p-4 space-y-2.5">
        {/* Bar Pilihan Efek Live (Sinkron berdua) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {PHOTO_EFFECTS.map((ef) => {
            const isSelected = activeEffect === ef.id;
            return (
              <button
                key={ef.id}
                onClick={() => handleSelectLiveEffect(ef.id)}
                disabled={isSessionRunning}
                className={`shrink-0 px-3 py-1 rounded-full text-xs font-mono font-bold border-2 border-darkCocoa transition ${
                  isSelected
                    ? "bg-darkCocoa text-cream"
                    : "bg-cream hover:bg-pastelPink/50 text-darkCocoa"
                }`}
              >
                {ef.emoji} {ef.label}
              </button>
            );
          })}
        </div>

        {/* Preview 4 Pasang Foto Kotak */}
        <div className="grid grid-cols-4 gap-2">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="bg-cream border-2 border-darkCocoa rounded-xl p-1 grid grid-cols-2 gap-1 aspect-[2/1]"
            >
              <div className="bg-darkCocoa/10 rounded overflow-hidden flex items-center justify-center aspect-square">
                {myPhotos[idx] ? (
                  <img
                    src={myPhotos[idx]}
                    alt={`You ${idx + 1}`}
                    style={{ filter: currentEffectObj.cssFilter }}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-[10px] font-mono text-darkCocoa/40">{idx + 1}A</span>
                )}
              </div>

              <div className="bg-darkCocoa/10 rounded overflow-hidden flex items-center justify-center aspect-square">
                {partnerPhotos[idx] ? (
                  <img
                    src={partnerPhotos[idx]}
                    alt={`Bestie ${idx + 1}`}
                    style={{ filter: currentEffectObj.cssFilter }}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-[10px] font-mono text-darkCocoa/40">{idx + 1}B</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Tombol Start & Retake */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleStartPhotobooth}
            disabled={!isConnected || isSessionRunning}
            className="flex-1 vintage-btn bg-pastelPink hover:bg-roseVintage/70 text-darkCocoa font-black py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-sm sm:text-base"
          >
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
            {isSessionRunning ? "Posing..." : "Start Photobooth"}
          </button>

          {myPhotos.length > 0 && !isSessionRunning && (
            <button
              onClick={handleRetakeLast}
              disabled={!isConnected}
              className="vintage-btn bg-cream hover:bg-pastelPink/40 text-darkCocoa font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-1.5 text-xs sm:text-sm"
            >
              <RotateCcw className="w-4 h-4" />
              Retake Last
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
