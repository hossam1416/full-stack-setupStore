"use client";

import { createTheme } from "@mui/material/styles";

// Fonts are loaded in app/layout.js and exposed as CSS variables.
export const FONTS = {
  display: "var(--font-display), system-ui, sans-serif", // Bungee Inline: big titles only (h1, h2)
  body: "var(--font-body), system-ui, sans-serif", // Chivo: text and smaller headings
  mono: "var(--font-mono), ui-monospace, monospace", // Chivo Mono: prices, specs, labels
};

// h1 / h2: Bungee Inline has a single weight (400) and only capital letters.
const display = {
  fontFamily: FONTS.display,
  fontWeight: 400,
  lineHeight: 1.1,
  letterSpacing: "0.01em",
};

// h3 - h6: Chivo, bold
const heading = (fontWeight = 700) => ({ fontFamily: FONTS.body, fontWeight, lineHeight: 1.2 });

// Two color schemes in one theme. MUI turns every color into a CSS variable
// (var(--mui-palette-...)), so switching light <-> dark only swaps a class on <html>:
// no page reload and no flash of the wrong colors.
const theme = createTheme({
  cssVariables: { colorSchemeSelector: "class" },

  colorSchemes: {
    light: {
      palette: {
        primary: { main: "#b91c1c", light: "#dc2626", dark: "#991b1b" }, // crimson
        success: { main: "#16a34a" },
        // a pinker red than the primary, so an error never looks like a normal button
        error: { main: "#e11d48" },
        warning: { main: "#d97706" },
        background: { default: "#f7f5f5", paper: "#ffffff" },
        text: { primary: "#18181b", secondary: "#5f5858" },
        divider: "#e7e1e1",
      },
    },
    dark: {
      palette: {
        primary: { main: "#ef4444", light: "#f87171", dark: "#dc2626" },
        success: { main: "#4ade80" },
        error: { main: "#fb7185" },
        warning: { main: "#fbbf24" },
        background: { default: "#0f0d0d", paper: "#181414" },
        text: { primary: "#f4efef", secondary: "#a39a9a" },
        divider: "#2a2323",
      },
    },
  },

  // Sharp, technical corners (MUI multiplies this: borderRadius: 2 = 8px)
  shape: { borderRadius: 4 },

  typography: {
    fontFamily: FONTS.body,
    h1: display,
    h2: display,
    h3: heading(),
    h4: heading(),
    h5: heading(600),
    h6: heading(600),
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
