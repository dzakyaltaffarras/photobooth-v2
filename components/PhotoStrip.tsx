"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, RotateCcw, PlusCircle, Printer, Sparkles, Wand2 } from "lucide-react";
import { PhotoEffectId } from "@/lib/peer";
import { PHOTO_EFFECTS, getEffectConfig } from "@/lib/effects";

interface PhotoStripProps {
  myPhotos: string[];
  partnerPhotos: string[];
  role: "host" | "guest";
  initialEffect: PhotoEffectId;
  onTakeAgain: () => void;
  onCreateNewRoom: () => void;
}

export type LayoutTemplateId =
  | "opt1-classic-vertical"
  | "opt2-square-duo"
  | "opt3-kawaii-blossom"
  | "opt4-cute-doodle"
  | "opt5-ldr-polaroid";

interface LayoutOption {
  id: LayoutTemplateId;
  title: string;
  subtitle: string;
  badge: string;
}

const LAYOUT_OPTIONS: LayoutOption[] = [
  {
    id: "opt1-classic-vertical",
    title: "1. Classic Strip",
    subtitle: "8 susun vertikal",
    badge: "V1",
  },
  {
    id: "opt2-square-duo",
    title: "2. Analog 1:1 Duo",
    subtitle: "Kotak 2×4 bersih",
    badge: "1:1",
  },
  {
    id: "opt3-kawaii-blossom",
    title: "3. Sakura Blossom",
    subtitle: "Bunga & pita lucu",
    badge: "🌸",
  },
  {
    id: "opt4-cute-doodle",
    title: "4. Cute Cartoons",
    subtitle: "Kucing, beruang & bintang",
    badge: "🐱",
  },
  {
    id: "opt5-ldr-polaroid",
    title: "5. LDR Love Card",
    subtitle: "Surat cinta & hati",
    badge: "💌",
  },
];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

function drawFilteredPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dWidth: number,
  dHeight: number,
  effectId: PhotoEffectId,
  radius = 0
) {
  const effect = getEffectConfig(effectId);
  const imgRatio = img.width / img.height;
  const targetRatio = dWidth / dHeight;

  let sx = 0;
  let sy = 0;
  let sWidth = img.width;
  let sHeight = img.height;

  if (imgRatio > targetRatio) {
    sWidth = img.height * targetRatio;
    sx = (img.width - sWidth) / 2;
  } else {
    sHeight = img.width / targetRatio;
    sy = (img.height - sHeight) / 2;
  }

  ctx.save();
  if (radius > 0) {
    ctx.beginPath();
    ctx.roundRect(dx, dy, dWidth, dHeight, radius);
    ctx.clip();
  }

  ctx.filter = effect.cssFilter;
  ctx.drawImage(img, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight);
  ctx.filter = "none";

  if (effect.tintOverlay) {
    ctx.fillStyle = effect.tintOverlay;
    ctx.fillRect(dx, dy, dWidth, dHeight);
  }

  if (effect.vignette) {
    const grad = ctx.createRadialGradient(
      dx + dWidth / 2,
      dy + dHeight / 2,
      Math.min(dWidth, dHeight) * 0.25,
      dx + dWidth / 2,
      dy + dHeight / 2,
      Math.max(dWidth, dHeight) * 0.72
    );
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(20,14,10,0.24)");
    ctx.fillStyle = grad;
    ctx.fillRect(dx, dy, dWidth, dHeight);
  }

  ctx.restore();
}

// --- HELPER GAMBAR HIASAN LUCU & BUNGA DI CANVAS ---
function drawFlower(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  petalColor: string,
  centerColor: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = petalColor;
  for (let i = 0; i < 5; i++) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.75, r * 0.48, r * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = centerColor;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCuteCat(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = "#3D2B2E";
  ctx.lineWidth = 2.5;

  // Telinga kiri & kanan
  ctx.beginPath();
  ctx.moveTo(-size * 0.75, -size * 0.2);
  ctx.lineTo(-size * 0.55, -size * 0.95);
  ctx.lineTo(-size * 0.1, -size * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(size * 0.75, -size * 0.2);
  ctx.lineTo(size * 0.55, -size * 0.95);
  ctx.lineTo(size * 0.1, -size * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Kepala bulat gemoy
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.85, size * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pipi blush pink
  ctx.fillStyle = "#FF9EB5";
  ctx.beginPath();
  ctx.ellipse(-size * 0.45, size * 0.12, size * 0.16, size * 0.1, 0, 0, Math.PI * 2);
  ctx.ellipse(size * 0.45, size * 0.12, size * 0.16, size * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mata & mulut kucing :3
  ctx.fillStyle = "#3D2B2E";
  ctx.beginPath();
  ctx.arc(-size * 0.28, -size * 0.05, size * 0.08, 0, Math.PI * 2);
  ctx.arc(size * 0.28, -size * 0.05, size * 0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(-size * 0.08, size * 0.14, size * 0.08, 0, Math.PI);
  ctx.arc(size * 0.08, size * 0.14, size * 0.08, 0, Math.PI);
  ctx.stroke();

  ctx.restore();
}

function drawCuteBear(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = "#C68B59";
  ctx.strokeStyle = "#3D2B2E";
  ctx.lineWidth = 2.5;

  // Telinga beruang
  ctx.beginPath();
  ctx.arc(-size * 0.58, -size * 0.55, size * 0.28, 0, Math.PI * 2);
  ctx.arc(size * 0.58, -size * 0.55, size * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Kepala
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.8, size * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Moncong cream
  ctx.fillStyle = "#FFF3E2";
  ctx.beginPath();
  ctx.ellipse(0, size * 0.14, size * 0.3, size * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mata & hidung
  ctx.fillStyle = "#3D2B2E";
  ctx.beginPath();
  ctx.arc(-size * 0.28, -size * 0.08, size * 0.08, 0, Math.PI * 2);
  ctx.arc(size * 0.28, -size * 0.08, size * 0.08, 0, Math.PI * 2);
  ctx.arc(0, size * 0.08, size * 0.09, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(-size, -size * 0.35, -size * 0.5, -size, 0, -size * 0.4);
  ctx.bezierCurveTo(size * 0.5, -size, size, -size * 0.35, 0, size * 0.35);
  ctx.fill();
  ctx.restore();
}

function drawSparkleStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(0, 0, size, 0);
  ctx.quadraticCurveTo(0, 0, 0, size);
  ctx.quadraticCurveTo(0, 0, -size, 0);
  ctx.quadraticCurveTo(0, 0, 0, -size);
  ctx.fill();
  ctx.restore();
}

export default function PhotoStrip({
  myPhotos,
  partnerPhotos,
  role,
  initialEffect,
  onTakeAgain,
  onCreateNewRoom,
}: PhotoStripProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stripDataUrl, setStripDataUrl] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(true);

  const [selectedLayout, setSelectedLayout] = useState<LayoutTemplateId>("opt2-square-duo");
  const [selectedEffect, setSelectedEffect] = useState<PhotoEffectId>(initialEffect);

  const leftPhotos = role === "host" ? myPhotos : partnerPhotos;
  const rightPhotos = role === "host" ? partnerPhotos : myPhotos;

  useEffect(() => {
    let isMounted = true;

    async function renderCanvas() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const today = new Date().toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

      // =========================================================================
      // OPSI 1: CLASSIC VERTICAL STRIP (Layout pertama: 600x1800, 8 susun vertikal)
      // =========================================================================
      if (selectedLayout === "opt1-classic-vertical") {
        const WIDTH = 600;
        const HEIGHT = 1800;
        const PADDING = 20;
        const GAP = 15;
        const PHOTO_W = 560;
        const PHOTO_H = 200;

        canvas.width = WIDTH;
        canvas.height = HEIGHT;

        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        ctx.strokeStyle = "#E4E4E7";
        ctx.lineWidth = 2;
        ctx.strokeRect(8, 8, WIDTH - 16, HEIGHT - 16);

        ctx.fillStyle = "#18181B";
        ctx.font = "900 32px 'Courier New', Courier, monospace";
        ctx.textAlign = "left";
        ctx.fillText("OTHER HALF", PADDING, PADDING + 32);

        ctx.fillStyle = "#52525B";
        ctx.font = "bold 16px 'Courier New', Courier, monospace";
        ctx.textAlign = "right";
        ctx.fillText(today.toUpperCase(), WIDTH - PADDING, PADDING + 30);

        ctx.strokeStyle = "#18181B";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(PADDING, PADDING + 44);
        ctx.lineTo(WIDTH - PADDING, PADDING + 44);
        ctx.stroke();

        const ordered8: string[] = [];
        for (let i = 0; i < 4; i++) {
          if (leftPhotos[i]) ordered8.push(leftPhotos[i]);
          if (rightPhotos[i]) ordered8.push(rightPhotos[i]);
        }

        const headerSpace = HEIGHT - PADDING * 2 - (PHOTO_H * 8 + GAP * 7);
        const startY = PADDING + headerSpace;

        for (let idx = 0; idx < 8; idx++) {
          const y = startY + idx * (PHOTO_H + GAP);
          if (ordered8[idx]) {
            const img = await loadImage(ordered8[idx]);
            drawFilteredPhoto(ctx, img, PADDING, y, PHOTO_W, PHOTO_H, selectedEffect);
          }
          ctx.strokeStyle = "#27272A";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(PADDING, y, PHOTO_W, PHOTO_H);
        }
      }

      // =========================================================================
      // OPSI 2: ANALOG 1:1 SQUARE DUO (Revisi rasio kotak 1:1 bersih 2 kolom x 4 baris)
      // =========================================================================
      else if (selectedLayout === "opt2-square-duo") {
        const WIDTH = 720;
        const PADDING_X = 28;
        const HEADER_H = 74;
        const FOOTER_H = 54;
        const COL_GAP = 14;
        const ROW_GAP = 16;
        const BOX = Math.floor((WIDTH - PADDING_X * 2 - COL_GAP) / 2); // 325px
        const HEIGHT = HEADER_H + BOX * 4 + ROW_GAP * 3 + FOOTER_H;

        canvas.width = WIDTH;
        canvas.height = HEIGHT;

        ctx.fillStyle = "#FAF5EE";
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        ctx.fillStyle = "#1C1917";
        ctx.font = "900 22px 'Courier New', Courier, monospace";
        ctx.textAlign = "left";
        ctx.fillText("OTHER HALF", PADDING_X, 44);

        ctx.fillStyle = "#57534E";
        ctx.font = "italic 600 16px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText("Analog Booth", WIDTH / 2, 43);

        ctx.fillStyle = "#1C1917";
        ctx.font = "bold 15px 'Courier New', Courier, monospace";
        ctx.textAlign = "right";
        ctx.fillText(today.toUpperCase(), WIDTH - PADDING_X, 43);

        for (let row = 0; row < 4; row++) {
          const y = HEADER_H + row * (BOX + ROW_GAP);
          const lx = PADDING_X;
          const rx = PADDING_X + BOX + COL_GAP;

          if (leftPhotos[row]) {
            const imgL = await loadImage(leftPhotos[row]);
            drawFilteredPhoto(ctx, imgL, lx, y, BOX, BOX, selectedEffect);
          }
          if (rightPhotos[row]) {
            const imgR = await loadImage(rightPhotos[row]);
            drawFilteredPhoto(ctx, imgR, rx, y, BOX, BOX, selectedEffect);
          }

          ctx.strokeStyle = "#D6CFC7";
          ctx.lineWidth = 2;
          ctx.strokeRect(lx, y, BOX, BOX);
          ctx.strokeRect(rx, y, BOX, BOX);
        }

        ctx.fillStyle = "#57534E";
        ctx.font = "bold 13px 'Courier New', Courier, monospace";
        ctx.textAlign = "center";
        ctx.fillText("♥ OTHER HALF LIVE • TWO CAMERAS, ONE STRIP ♥", WIDTH / 2, HEIGHT - 22);
      }

      // =========================================================================
      // OPSI 3: SAKURA BLOSSOM (Strip pink pastel + hiasan bunga-bunga & kelopak lucu)
      // =========================================================================
      else if (selectedLayout === "opt3-kawaii-blossom") {
        const WIDTH = 740;
        const PADDING_X = 34;
        const HEADER_H = 92;
        const FOOTER_H = 74;
        const COL_GAP = 16;
        const ROW_GAP = 18;
        const BOX = Math.floor((WIDTH - PADDING_X * 2 - COL_GAP) / 2); // 328px
        const HEIGHT = HEADER_H + BOX * 4 + ROW_GAP * 3 + FOOTER_H;

        canvas.width = WIDTH;
        canvas.height = HEIGHT;

        // Background gradient pink lembut
        const bgGrad = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
        bgGrad.addColorStop(0, "#FFE4EC");
        bgGrad.addColorStop(0.5, "#FFF3F7");
        bgGrad.addColorStop(1, "#FFD6E4");
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        // Bingkai garis putus-putus lucu
        ctx.strokeStyle = "#F472B6";
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 8]);
        ctx.strokeRect(14, 14, WIDTH - 28, HEIGHT - 28);
        ctx.setLineDash([]);

        // Header Judul
        ctx.fillStyle = "#9D174D";
        ctx.font = "900 26px 'Courier New', Courier, monospace";
        ctx.textAlign = "center";
        ctx.fillText("✿ OTHER HALF BLOSSOM ✿", WIDTH / 2, 48);

        ctx.fillStyle = "#BE185D";
        ctx.font = "bold 14px 'Courier New', Courier, monospace";
        ctx.fillText(`BLOOMING TOGETHER • ${today.toUpperCase()}`, WIDTH / 2, 72);

        for (let row = 0; row < 4; row++) {
          const y = HEADER_H + row * (BOX + ROW_GAP);
          const lx = PADDING_X;
          const rx = PADDING_X + BOX + COL_GAP;

          // Frame putih di belakang tiap foto kotak rounded
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath();
          ctx.roundRect(lx - 5, y - 5, BOX + 10, BOX + 10, 18);
          ctx.roundRect(rx - 5, y - 5, BOX + 10, BOX + 10, 18);
          ctx.fill();

          if (leftPhotos[row]) {
            const imgL = await loadImage(leftPhotos[row]);
            drawFilteredPhoto(ctx, imgL, lx, y, BOX, BOX, selectedEffect, 14);
          }
          if (rightPhotos[row]) {
            const imgR = await loadImage(rightPhotos[row]);
            drawFilteredPhoto(ctx, imgR, rx, y, BOX, BOX, selectedEffect, 14);
          }
        }

        // Dekorasi Bunga-bunga Sakura di sudut & sela-sela frame!
        drawFlower(ctx, 44, 46, 20, "#FF8FAB", "#FFE066");
        drawFlower(ctx, WIDTH - 44, 46, 20, "#FF8FAB", "#FFE066");
        drawFlower(ctx, WIDTH / 2, HEADER_H + BOX + ROW_GAP / 2, 22, "#FB6F92", "#FFF3B0");
        drawFlower(ctx, 32, HEADER_H + BOX * 2 + ROW_GAP * 1.5, 18, "#FFB3C6", "#FFE066");
        drawFlower(ctx, WIDTH - 32, HEADER_H + BOX * 2 + ROW_GAP * 1.5, 18, "#FFB3C6", "#FFE066");
        drawFlower(ctx, WIDTH / 2, HEADER_H + BOX * 3 + ROW_GAP * 2.5, 22, "#FB6F92", "#FFF3B0");
        drawFlower(ctx, 56, HEIGHT - 38, 19, "#FF8FAB", "#FFE066");
        drawFlower(ctx, WIDTH - 56, HEIGHT - 38, 19, "#FF8FAB", "#FFE066");

        ctx.fillStyle = "#9D174D";
        ctx.font = "900 15px 'Courier New', Courier, monospace";
        ctx.textAlign = "center";
        ctx.fillText("🌸 YOU ARE MY FAVORITE NOTIFICATION 🌸", WIDTH / 2, HEIGHT - 32);
      }

      // =========================================================================
      // OPSI 4: CUTE CARTOONS (Kartun kucing putih, beruang gemoy, bintang & blush)
      // =========================================================================
      else if (selectedLayout === "opt4-cute-doodle") {
        const WIDTH = 740;
        const PADDING_X = 34;
        const HEADER_H = 104;
        const FOOTER_H = 84;
        const COL_GAP = 16;
        const ROW_GAP = 18;
        const BOX = Math.floor((WIDTH - PADDING_X * 2 - COL_GAP) / 2);
        const HEIGHT = HEADER_H + BOX * 4 + ROW_GAP * 3 + FOOTER_H;

        canvas.width = WIDTH;
        canvas.height = HEIGHT;

        // Background cream hangat ala buku stiker
        ctx.fillStyle = "#FFF8E7";
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        // Polka dot pastel lembut
        ctx.fillStyle = "#FDE2E4";
        for (let px = 30; px < WIDTH; px += 55) {
          for (let py = 30; py < HEIGHT; py += 55) {
            ctx.beginPath();
            ctx.arc(px, py, 5, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Banner Judul Komik Lucu
        ctx.fillStyle = "#FFD1DC";
        ctx.strokeStyle = "#3D2B2E";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(130, 22, WIDTH - 260, 56, 28);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#3D2B2E";
        ctx.font = "900 22px 'Courier New', Courier, monospace";
        ctx.textAlign = "center";
        ctx.fillText("★ PAW-SOME DUO ★", WIDTH / 2, 50);
        ctx.font = "bold 12px 'Courier New', Courier, monospace";
        ctx.fillText(today.toUpperCase(), WIDTH / 2, 68);

        // Kartun Kucing & Beruang mengintip di kiri & kanan header!
        drawCuteCat(ctx, 74, 56, 34, "#FFFFFF");
        drawCuteBear(ctx, WIDTH - 74, 56, 34);

        for (let row = 0; row < 4; row++) {
          const y = HEADER_H + row * (BOX + ROW_GAP);
          const lx = PADDING_X;
          const rx = PADDING_X + BOX + COL_GAP;

          if (leftPhotos[row]) {
            const imgL = await loadImage(leftPhotos[row]);
            drawFilteredPhoto(ctx, imgL, lx, y, BOX, BOX, selectedEffect, 16);
          }
          if (rightPhotos[row]) {
            const imgR = await loadImage(rightPhotos[row]);
            drawFilteredPhoto(ctx, imgR, rx, y, BOX, BOX, selectedEffect, 16);
          }

          ctx.strokeStyle = "#3D2B2E";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(lx, y, BOX, BOX, 16);
          ctx.stroke();
          ctx.beginPath();
          ctx.roundRect(rx, y, BOX, BOX, 16);
          ctx.stroke();
        }

        // Stiker bintang & hati di sela foto
        drawSparkleStar(ctx, WIDTH / 2, HEADER_H + BOX + ROW_GAP / 2, 18, "#FBBF24");
        drawHeart(ctx, WIDTH / 2, HEADER_H + BOX * 2 + ROW_GAP * 1.5, 18, "#FB7185");
        drawSparkleStar(ctx, WIDTH / 2, HEADER_H + BOX * 3 + ROW_GAP * 2.5, 18, "#60A5FA");

        // Kartun kecil di bawah strip
        drawCuteBear(ctx, 75, HEIGHT - 42, 26);
        drawCuteCat(ctx, WIDTH - 75, HEIGHT - 42, 26, "#FFFFFF");

        ctx.fillStyle = "#3D2B2E";
        ctx.font = "900 15px 'Courier New', Courier, monospace";
        ctx.textAlign = "center";
        ctx.fillText("MEOW & BEAR • BESTIE / LDR CLUB", WIDTH / 2, HEIGHT - 36);
      }

      // =========================================================================
      // OPSI 5: LDR LOVE CARD (Tema surat cinta jarak jauh, stempel pos & hati)
      // =========================================================================
      else if (selectedLayout === "opt5-ldr-polaroid") {
        const WIDTH = 740;
        const PADDING_X = 34;
        const HEADER_H = 96;
        const FOOTER_H = 82;
        const COL_GAP = 16;
        const ROW_GAP = 18;
        const BOX = Math.floor((WIDTH - PADDING_X * 2 - COL_GAP) / 2);
        const HEIGHT = HEADER_H + BOX * 4 + ROW_GAP * 3 + FOOTER_H;

        canvas.width = WIDTH;
        canvas.height = HEIGHT;

        // Kertas kartu pos vintage biru langit lembut + cream
        ctx.fillStyle = "#F4F8FF";
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        // Border garis miring ala amplop surat udara (Airmail)
        ctx.strokeStyle = "#EF4444";
        ctx.lineWidth = 6;
        ctx.strokeRect(10, 10, WIDTH - 20, HEIGHT - 20);

        ctx.fillStyle = "#1E3A8A";
        ctx.font = "900 24px 'Courier New', Courier, monospace";
        ctx.textAlign = "left";
        ctx.fillText("✈ OTHER HALF AIRMAIL", PADDING_X, 46);

        ctx.fillStyle = "#DC2626";
        ctx.font = "bold 13px 'Courier New', Courier, monospace";
        ctx.fillText("MILES APART, CLOSE AT HEART", PADDING_X, 68);

        // Stempel pos di kanan atas
        ctx.strokeStyle = "#DC2626";
        ctx.lineWidth = 2;
        ctx.strokeRect(WIDTH - PADDING_X - 118, 24, 118, 50);
        ctx.fillStyle = "#DC2626";
        ctx.font = "bold 12px 'Courier New', Courier, monospace";
        ctx.textAlign = "center";
        ctx.fillText("POSTMARKED", WIDTH - PADDING_X - 59, 44);
        ctx.fillText(today.toUpperCase(), WIDTH - PADDING_X - 59, 62);

        for (let row = 0; row < 4; row++) {
          const y = HEADER_H + row * (BOX + ROW_GAP);
          const lx = PADDING_X;
          const rx = PADDING_X + BOX + COL_GAP;

          if (leftPhotos[row]) {
            const imgL = await loadImage(leftPhotos[row]);
            drawFilteredPhoto(ctx, imgL, lx, y, BOX, BOX, selectedEffect, 8);
          }
          if (rightPhotos[row]) {
            const imgR = await loadImage(rightPhotos[row]);
            drawFilteredPhoto(ctx, imgR, rx, y, BOX, BOX, selectedEffect, 8);
          }

          ctx.strokeStyle = "#93C5FD";
          ctx.lineWidth = 2.5;
          ctx.strokeRect(lx, y, BOX, BOX);
          ctx.strokeRect(rx, y, BOX, BOX);

          // Hati merah kecil di tengah jembatan antara 2 kamera
          drawHeart(ctx, WIDTH / 2, y + BOX / 2, 15, "#EF4444");
        }

        drawHeart(ctx, 56, HEIGHT - 40, 16, "#EF4444");
        drawHeart(ctx, WIDTH - 56, HEIGHT - 40, 16, "#EF4444");

        ctx.fillStyle = "#1E3A8A";
        ctx.font = "900 15px 'Courier New', Courier, monospace";
        ctx.textAlign = "center";
        ctx.fillText("♥ CONNECTED LIVE ACROSS THE DISTANCE ♥", WIDTH / 2, HEIGHT - 34);
      }

      if (isMounted) {
        setStripDataUrl(canvas.toDataURL("image/png"));
        setIsGenerating(false);
      }
    }

    renderCanvas();

    return () => {
      isMounted = false;
    };
  }, [leftPhotos, rightPhotos, selectedLayout, selectedEffect]);

  const handleDownloadPNG = () => {
    if (!stripDataUrl) return;
    const link = document.createElement("a");
    link.download = `other-half-${selectedLayout}-${Date.now()}.png`;
    link.href = stripDataUrl;
    link.click();
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-2xl vintage-card rounded-3xl p-4 sm:p-7 text-center">
        {/* Header Mesin Cetak */}
        <div className="bg-darkCocoa text-cream rounded-2xl p-3 mb-4 flex items-center justify-center gap-2 shadow-inner">
          <Printer className="w-5 h-5 text-pastelPink animate-pulse" />
          <span className="font-mono text-xs sm:text-sm font-bold tracking-widest uppercase">
            {isGenerating ? "DEVELOPING FILM..." : "CUSTOMIZE & DOWNLOAD YOUR STRIP!"}
          </span>
        </div>

        {/* 1. PILIH 5 FORMAT LAYOUT & HIASAN */}
        <div className="mb-3 text-left">
          <p className="text-xs font-mono font-black uppercase tracking-wider text-darkCocoa/80 mb-1.5 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-roseVintage" /> Pilih Format &amp; Hiasan Frame (5 Opsi):
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
            {LAYOUT_OPTIONS.map((opt) => {
              const active = selectedLayout === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => setSelectedLayout(opt.id)}
                  className={`p-2 rounded-xl border-2 border-darkCocoa text-left transition ${
                    active
                      ? "bg-pastelPink shadow-[2px_2px_0px_#3D2B2E] font-black"
                      : "bg-cream/80 hover:bg-pastelPink/30"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono font-black">
                    <span>{opt.badge}</span>
                  </div>
                  <div className="text-[11px] font-bold leading-tight mt-0.5 truncate">
                    {opt.title}
                  </div>
                  <div className="text-[9px] text-darkCocoa/70 truncate">{opt.subtitle}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. PILIH 6 EFEK WARNA / FILTER FOTO */}
        <div className="mb-4 text-left">
          <p className="text-xs font-mono font-black uppercase tracking-wider text-darkCocoa/80 mb-1.5 flex items-center gap-1.5">
            <Wand2 className="w-3.5 h-3.5 text-roseVintage" /> Pilih Efek Warna Foto:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {PHOTO_EFFECTS.map((ef) => {
              const active = selectedEffect === ef.id;
              return (
                <button
                  key={ef.id}
                  onClick={() => setSelectedEffect(ef.id)}
                  className={`px-2.5 py-1 rounded-full text-xs font-mono font-bold border-2 border-darkCocoa transition ${
                    active
                      ? "bg-darkCocoa text-cream"
                      : "bg-white hover:bg-pastelPink/40 text-darkCocoa"
                  }`}
                >
                  {ef.emoji} {ef.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Preview Strip Keluar dari Printer */}
        <div className="relative bg-darkCocoa/15 rounded-2xl p-4 border-2 border-darkCocoa overflow-hidden">
          <div className="w-full h-3 bg-darkCocoa rounded-full mb-2 shadow-md" />

          <div className="max-h-[54vh] overflow-y-auto flex justify-center py-2">
            <canvas ref={canvasRef} className="hidden" />

            {stripDataUrl && (
              <img
                src={stripDataUrl}
                alt="Other Half Photobooth Strip"
                className="w-56 sm:w-64 h-auto shadow-2xl border border-zinc-400 animate-printer"
              />
            )}
          </div>
        </div>

        {/* Tombol Download & Ulang */}
        <div className="mt-5 space-y-3">
          <button
            onClick={handleDownloadPNG}
            disabled={!stripDataUrl}
            className="w-full vintage-btn bg-pastelPink hover:bg-roseVintage/70 text-darkCocoa font-black py-3.5 px-6 rounded-2xl flex items-center justify-center gap-2 text-base"
          >
            <Download className="w-5 h-5" />
            Download PNG HD
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={onTakeAgain}
              className="vintage-btn bg-cream hover:bg-pastelPink/40 text-darkCocoa font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-sm"
            >
              <RotateCcw className="w-4 h-4" />
              Take Again
            </button>

            <button
              onClick={onCreateNewRoom}
              className="vintage-btn bg-darkCocoa text-cream font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-sm"
            >
              <PlusCircle className="w-4 h-4" />
              Create New Room
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
