// Reversia's shared design tokens — the fresh light look, following the
// soft-green reference: sage background, white cards, bright leaf green.
// The Phase 1 bold dark palette is kept intact below as BOLD_TOKENS so the
// dark look stays available (ThemeProvider "bold").
//
// Palette discipline: one leaf green for progress and actions, one warm
// amber for warnings and celebration, dark green-black text on soft sage.
// Colour means state, never decoration.
export const T = {
  BG: "#F7F8F6",
  SURFACE: "#FFFFFF",
  PRIMARY: "#1B5E3A",
  PRIMARY_LIGHT: "#EFF3EE",
  SECONDARY: "#2E7D4F",
  SECONDARY_LIGHT: "#E6EFE8",
  TEXT: "#121C16",
  MUTED: "#627067",
  BORDER: "#E4EAE3",
  ACCENT: "#2E7D4F",
  SUCCESS: "#2E7D4F",
  WARNING: "#D97706",
  DANGER: "#D96C83",
  WHITE: "#FFFFFF",
  INK: "#121C16",
  // Backwards-compatible aliases used by older components.
  CARD: "#FFFFFF",
  AMBER: "#D97706",
  AMBER_LIGHT: "#FEF3C7",
  SAGE: "#2E7D4F",
  RED: "#D96C83",
};

// Phase 1 bold dark-first palette, kept intact. The ThemeProvider "bold"
// variant uses these values; nothing in the fresh look depends on them.
export const BOLD_TOKENS = {
  BG: "#0F1512",
  SURFACE: "#1B221D",
  PRIMARY: "#A3E635",
  PRIMARY_LIGHT: "#242E26",
  SECONDARY: "#7CC36A",
  SECONDARY_LIGHT: "#2E3A32",
  TEXT: "#F3EFE3",
  MUTED: "#9AA79B",
  BORDER: "#2E3A32",
  ACCENT: "#A3E635",
  SUCCESS: "#A3E635",
  WARNING: "#F2A93B",
  DANGER: "#E86A6A",
  WHITE: "#FFFFFF",
  CARD: "#1B221D",
  AMBER: "#F2A93B",
  AMBER_LIGHT: "#2E3A32",
  SAGE: "#7CC36A",
  RED: "#E86A6A",
};

// Bundled fonts (assets/fonts). Loaded by ThemeProvider on startup;
// components fall back to the system font until the files are ready.
export const FONTS = {
  display: "PlusJakartaSans-Regular",
  body: "DMSans-Regular",
};

export default T;
