"use client";

import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { AuthProvider } from "@/context/AuthContext";
import BackgroundLines from "@/components/BackgroundLines";
import theme from "@/theme/theme";

// Everything every page needs: the theme (light by default), the neon lines moving in the background
// and the logged-in user.
// Page layouts (header, footer...) live in each route group's own layout.js.
export default function Providers({ children }) {
  return (
    <ThemeProvider theme={theme} defaultMode="light">
      <CssBaseline />
      <BackgroundLines />
      <AuthProvider>{children}</AuthProvider>
    </ThemeProvider>
  );
}
