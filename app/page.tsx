"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Copy, Check, Share2, Sparkles, ArrowRight, Users, Heart } from "lucide-react";

function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export default function HomePage() {
  const router = useRouter();
  const [mode, setMode] = useState<"home" | "create" | "join">("home");
  const [createdCode, setCreatedCode] = useState<string>("");
  const [joinCode, setJoinCode] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const handleCreateClick = () => {
    const code = generateRoomCode();
    setCreatedCode(code);
    setMode("create");
    setError("");
  };

  const handleCopyCode = async () => {
    if (!createdCode) return;
    try {
      await navigator.clipboard.writeText(createdCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Gagal menyalin code, silakan salin manual.");
    }
  };

  const handleShareWhatsApp = () => {
    const text = `Yuk foto bareng LIVE di OTHER HALF Photobooth! 📸💕\n\nMasukin Room Code ini:\n*${createdCode}*\n\nBuka di: ${window.location.origin}`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const handleStartHostLive = () => {
    router.push(`/live/${createdCode}?role=host`);
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (cleaned.length !== 6) {
      setError("Room Code harus 6 karakter ya!");
      return;
    }
    router.push(`/live/${cleaned}?role=guest`);
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md vintage-card rounded-3xl p-6 sm:p-8 text-center relative overflow-hidden">
        <div className="flex items-center justify-between border-b-2 border-dashed border-darkCocoa/40 pb-4 mb-6">
          <span className="text-xs font-mono font-bold tracking-widest uppercase bg-pastelPink px-3 py-1 rounded-full border border-darkCocoa flex items-center gap-1">
            <Heart className="w-3 h-3 fill-roseVintage text-darkCocoa" /> LDR EDITION
          </span>
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-full bg-roseVintage border border-darkCocoa" />
            <span className="w-3 h-3 rounded-full bg-pastelPink border border-darkCocoa" />
            <span className="w-3 h-3 rounded-full bg-cream border border-darkCocoa" />
          </div>
        </div>

        <div className="mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-pastelPink border-2 border-darkCocoa mb-3 shadow-[3px_3px_0px_#3D2B2E]">
            <Camera className="w-7 h-7 text-darkCocoa" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-darkCocoa font-mono">
            OTHER HALF LIVE
          </h1>
          <p className="text-sm text-darkCocoa/80 mt-2 font-medium">
            Photobooth split-screen real-time buat pasangan LDR &amp; bestie beda kota. Satu frame, dua kamera, langsung cetak!
          </p>
        </div>

        {mode === "home" && (
          <div className="space-y-4">
            <button
              onClick={handleCreateClick}
              className="w-full vintage-btn bg-pastelPink hover:bg-roseVintage/60 text-darkCocoa font-black py-4 px-6 rounded-2xl flex items-center justify-center gap-3 text-lg"
            >
              <Sparkles className="w-5 h-5" />
              Create Room
            </button>

            <button
              onClick={() => {
                setMode("join");
                setError("");
              }}
              className="w-full vintage-btn bg-cream hover:bg-pastelPink/40 text-darkCocoa font-black py-4 px-6 rounded-2xl flex items-center justify-center gap-3 text-lg"
            >
              <Users className="w-5 h-5" />
              Join Room
            </button>

            <div className="pt-4 border-t-2 border-dashed border-darkCocoa/30">
              <form onSubmit={handleJoinSubmit} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="KODE 6 DIGIT"
                  className="flex-1 bg-cream border-2 border-darkCocoa rounded-xl px-3 py-2.5 text-center font-mono font-black tracking-widest uppercase placeholder:text-darkCocoa/40 focus:outline-none focus:bg-pastelPink/20"
                />
                <button
                  type="submit"
                  className="vintage-btn bg-darkCocoa text-cream font-bold px-4 py-2.5 rounded-xl text-sm"
                >
                  Join
                </button>
              </form>
              {error && <p className="text-xs font-bold text-red-600 mt-2">{error}</p>}
            </div>
          </div>
        )}

        {mode === "create" && (
          <div className="space-y-5">
            <div className="bg-cream border-2 border-darkCocoa rounded-2xl p-5">
              <p className="text-xs font-mono uppercase tracking-widest text-darkCocoa/70 mb-1">
                YOUR ROOM CODE
              </p>
              <div className="text-4xl sm:text-5xl font-mono font-black tracking-[0.2em] text-darkCocoa select-all my-2">
                {createdCode}
              </div>
              <p className="text-xs text-darkCocoa/75">
                Kirim kode ini ke doi / bestie kamu buat masuk bareng
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleCopyCode}
                className="vintage-btn bg-cream text-darkCocoa font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-sm"
              >
                {copied ? <Check className="w-4 h-4 text-green-700" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copied!" : "Copy Code"}
              </button>

              <button
                onClick={handleShareWhatsApp}
                className="vintage-btn bg-[#D9FDD3] text-darkCocoa font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-sm"
              >
                <Share2 className="w-4 h-4" />
                Share to WA
              </button>
            </div>

            <button
              onClick={handleStartHostLive}
              className="w-full vintage-btn bg-pastelPink hover:bg-roseVintage/70 text-darkCocoa font-black py-4 px-6 rounded-2xl flex items-center justify-center gap-2 text-lg"
            >
              Start Live
              <ArrowRight className="w-5 h-5" />
            </button>

            <button
              onClick={() => setMode("home")}
              className="text-xs font-mono underline text-darkCocoa/70 hover:text-darkCocoa"
            >
              ← Kembali
            </button>
          </div>
        )}

        {mode === "join" && (
          <form onSubmit={handleJoinSubmit} className="space-y-4">
            <div className="bg-cream border-2 border-darkCocoa rounded-2xl p-5">
              <label className="block text-xs font-mono uppercase tracking-widest text-darkCocoa/70 mb-2">
                MASUKKAN 6 DIGIT ROOM CODE
              </label>
              <input
                type="text"
                maxLength={6}
                autoFocus
                value={joinCode}
                onChange={(e) => {
                  setJoinCode(e.target.value.toUpperCase());
                  setError("");
                }}
                placeholder="K7P2A9"
                className="w-full bg-white border-2 border-darkCocoa rounded-xl py-3 px-4 text-center text-3xl font-mono font-black tracking-[0.25em] uppercase focus:outline-none focus:bg-pastelPink/20"
              />
              {error && <p className="text-xs font-bold text-red-600 mt-2">{error}</p>}
            </div>

            <button
              type="submit"
              className="w-full vintage-btn bg-pastelPink hover:bg-roseVintage/70 text-darkCocoa font-black py-4 px-6 rounded-2xl flex items-center justify-center gap-2 text-lg"
            >
              Connect &amp; Start Live
              <ArrowRight className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setMode("home")}
              className="text-xs font-mono underline text-darkCocoa/70 hover:text-darkCocoa"
            >
              ← Kembali
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
