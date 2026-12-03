import { PhotoEffectId } from "./peer";

export interface PhotoEffectConfig {
  id: PhotoEffectId;
  label: string;
  emoji: string;
  cssFilter: string;
  tintOverlay?: string;
  vignette?: boolean;
}

export const PHOTO_EFFECTS: PhotoEffectConfig[] = [
  {
    id: "natural",
    label: "True Color",
    emoji: "🌈",
    cssFilter: "contrast(104%) saturate(112%) brightness(103%)",
  },
  {
    id: "vintage-warm",
    label: "Analog Warm",
    emoji: "🎞️",
    cssFilter: "grayscale(68%) sepia(32%) contrast(114%) brightness(102%)",
    vignette: true,
  },
  {
    id: "bw-classic",
    label: "Classic B&W",
    emoji: "🖤",
    cssFilter: "grayscale(100%) contrast(118%) brightness(102%)",
    vignette: true,
  },
  {
    id: "soft-pink",
    label: "Peachy Glow",
    emoji: "🌸",
    cssFilter: "brightness(106%) contrast(102%) saturate(118%) sepia(10%)",
    tintOverlay: "rgba(255, 182, 193, 0.16)",
  },
  {
    id: "retro-ccd",
    label: "2000s Digicam",
    emoji: "📷",
    cssFilter: "contrast(116%) saturate(128%) brightness(104%) hue-rotate(-6deg)",
    tintOverlay: "rgba(255, 232, 180, 0.14)",
    vignette: true,
  },
  {
    id: "film-fade",
    label: "Dreamy Film",
    emoji: "☁️",
    cssFilter: "contrast(94%) brightness(107%) saturate(92%) sepia(14%)",
    tintOverlay: "rgba(210, 225, 255, 0.15)",
  },
];

export function getEffectConfig(id: PhotoEffectId): PhotoEffectConfig {
  return PHOTO_EFFECTS.find((e) => e.id === id) || PHOTO_EFFECTS[0];
}
