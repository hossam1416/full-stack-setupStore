"use client";

import { createTheme } from "@mui/material/styles";

// Fonts are loaded in app/layout.js and exposed as CSS variables.
export const FONTS = {
  heading: "var(--font-heading), system-ui, sans-serif", // Saira: squared, like the logo text
  body: "var(--font-body), system-ui, sans-serif", // IBM Plex Sans
  mono: "var(--font-mono), ui-monospace, monospace", // IBM Plex Mono: specs, numbers, labels
};

const heading = (fontSize, extra = {}) => ({
  fontFamily: FONTS.heading,
  fontWeight: 700,
  lineHeight: 1.1,
  ...(fontSize && { fontSize }),
  ...extra,
});

// Two color schemes in one theme. MUI turns every color into a CSS variable
// (var(--mui-palette-...)), so switching light <-> dark only swaps a class on <html>:
// no page reload and no flash of the wrong colors.
const theme = createTheme({
  cssVariables: { colorSchemeSelector: "class" },

  colorSchemes: {
    light: {
      palette: {
        primary: { main: "#2563eb", light: "#60a5fa", dark: "#1d4ed8" }, // the logo blue
        success: { main: "#16a34a" },
        error: { main: "#dc2626" },
        warning: { main: "#d97706" },
        background: { default: "#f6f7f9", paper: "#ffffff" },
        text: { primary: "#0b1220", secondary: "#5b6474" },
        divider: "#dfe3ea",
      },
    },
    dark: {
      palette: {
        primary: { main: "#60a5fa", light: "#93c5fd", dark: "#3b82f6" },
        success: { main: "#4ade80" },
        error: { main: "#f87171" },
        warning: { main: "#fbbf24" },
        background: { default: "#0a0f1a", paper: "#101725" },
        text: { primary: "#eef2f7", secondary: "#8f9bb0" },
        divider: "#1e2737",
      },
    },
  },

  // Sharp, technical corners (MUI multiplies this: borderRadius: 2 = 8px)
  shape: { borderRadius: 4 },

  typography: {
    fontFamily: FONTS.body,
    h1: heading(undefined, {
      fontWeight: 800,
      textTransform: "uppercase",
      letterSpacing: "-0.01em",
    }),
    h2: heading(undefined, { fontWeight: 800 }),
    h3: heading(),
    h4: heading(),
    h5: heading(undefined, { fontWeight: 600 }),
    h6: heading(undefined, { fontWeight: 600 }),
    overline: { fontFamily: FONTS.mono, fontWeight: 500, letterSpacing: "0.08em" },
    button: { textTransform: "none", fontWeight: 600 },
  },

  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { paddingInline: 20 } },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: ({ theme }) => ({
          border: `1px solid ${theme.vars.palette.divider}`,
          transition: "border-color 0.2s",
        }),
      },
    },
    MuiChip: {
      styleOverrides: { root: { borderRadius: 4, fontFamily: FONTS.mono, fontSize: 12 } },
    },
    MuiTextField: {
      defaultProps: { fullWidth: true },
    },
  },
});

export default theme;
