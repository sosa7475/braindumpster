import { Platform } from "react-native";

export const theme = {
  colors: {
    bg: "#0A0A0A",
    bgRaised: "#121212",
    surface: "#1A1A1A",
    border: "rgba(255,255,255,0.06)",
    borderStrong: "rgba(255,255,255,0.12)",
    text: "#F5F1E8",
    textMute: "#8B8B8B",
    accent: "#F5A623",
    accentSoft: "rgba(245,166,35,0.18)",
    accentAlt: "#6C63FF",
    danger: "#E5484D",
  },
  // Defaults are RN platform fonts. To use the brand fonts (Space Mono /
  // Fraunces / Inter), drop the .ttf files into assets/fonts/, re-enable
  // expo-font loading in app/_layout.tsx, then update these values to
  // "SpaceMono" / "Fraunces" / "Inter".
  font: {
    mono: Platform.OS === "ios" ? "Menlo" : "monospace",
    serif: Platform.OS === "ios" ? "Georgia" : "serif",
    sans: Platform.OS === "ios" ? "System" : "sans-serif",
  },
  radius: {
    card: 16,
    pill: 999,
  },
} as const;

export type Theme = typeof theme;
