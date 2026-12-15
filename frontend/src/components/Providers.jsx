"use client";

import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { AuthProvider } from "@/context/AuthContext";
import BackgroundLines from "@/components/BackgroundLines";
import theme from "@/theme/theme";

export default function Providers({ children }) {
  return (
    <ThemeProvider theme={theme} defaultMode="light">
      <CssBaseline />
      <BackgroundLines />
      <AuthProvider>{children}</AuthProvider>
    </ThemeProvider>
  );
}
