import { Platform, StyleSheet } from "react-native";

if (Platform.OS === "web" && typeof document !== "undefined") {
  if (!document.querySelector('link[data-signal-fonts]')) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=JetBrains+Mono:wght@300;400;500;600;700&display=swap";
    link.setAttribute("data-signal-fonts", "true");
    document.head.appendChild(link);
  }
}

export const FONT_DISPLAY = Platform.OS === "web" ? "Syne, system-ui, sans-serif" : Platform.OS === "ios" ? "System" : "sans-serif";
export const FONT_MONO = Platform.OS === "web" ? "'JetBrains Mono', monospace" : Platform.OS === "ios" ? "Menlo" : "monospace";

export const OB = {
  bg: "#000000",
  surface: "#080808",
  surfaceHover: "#111111",
  border: "#161616",
  borderBright: "#2A2A2A",
  accent: "#00FF88",
  accentDim: "rgba(0, 255, 136, 0.08)",
  accentGlow: "rgba(0, 255, 136, 0.15)",
  textPrimary: "#FFFFFF",
  textSecondary: "#AAAAAA",
  textMuted: "#777777",
  danger: "#FF3366",
  dangerDim: "rgba(255, 51, 102, 0.08)",
  warning: "#FFB000",
  warningDim: "rgba(255, 176, 0, 0.08)",
};

export const TYPO = StyleSheet.create({
  h1: { fontFamily: FONT_DISPLAY, fontSize: 38, fontWeight: "800", color: OB.textPrimary, letterSpacing: -1.8 },
  h2: { fontFamily: FONT_DISPLAY, fontSize: 20, fontWeight: "700", color: OB.textPrimary, letterSpacing: -0.6 },
  h3: { fontFamily: FONT_DISPLAY, fontSize: 15, fontWeight: "600", color: OB.textPrimary, letterSpacing: -0.2 },
  dataXl: { fontFamily: FONT_MONO, fontSize: 54, fontWeight: "700", color: OB.accent, fontVariant: ["tabular-nums"], letterSpacing: -2.5 },
  dataLg: { fontFamily: FONT_MONO, fontSize: 34, fontWeight: "700", color: OB.accent, fontVariant: ["tabular-nums"], letterSpacing: -1.2 },
  dataMd: { fontFamily: FONT_MONO, fontSize: 17, fontWeight: "600", color: OB.textPrimary, fontVariant: ["tabular-nums"] },
  label: { fontFamily: FONT_MONO, fontSize: 10, color: OB.textSecondary, letterSpacing: 1.8, textTransform: "uppercase" },
  body: { fontFamily: FONT_MONO, fontSize: 13, color: OB.textSecondary, lineHeight: 20, letterSpacing: -0.2 },
  small: { fontFamily: FONT_MONO, fontSize: 10, color: OB.textMuted, letterSpacing: 0.5 },
});
