"use client";

import { Box, Typography } from "@mui/material";
import { GuestOnly } from "@/components/AuthGuards";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import MonoLabel from "@/components/MonoLabel";
import FadeIn from "@/components/FadeIn";
import { gridPattern } from "@/theme/patterns";

// Login / register / forgot / reset share this screen:
// the form on one side, a brand panel on the other (hidden on phones).
// Logged-in users never see it (GuestOnly sends them to the dashboard).
export default function AuthLayout({ children }) {
  return (
    <GuestOnly>
      <Box sx={{ minHeight: "100vh", display: "grid", gridTemplateColumns: { md: "1fr 1fr" } }}>
        <Box sx={{ display: "flex", flexDirection: "column", p: { xs: 2, sm: 4 } }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Logo />
            <ThemeToggle />
          </Box>

          <Box sx={{ flex: 1, display: "grid", placeItems: "center", py: 4 }}>
            <FadeIn style={{ width: "100%", maxWidth: 420 }}>{children}</FadeIn>
          </Box>
        </Box>

        <BrandPanel />
      </Box>
    </GuestOnly>
  );
}

const POINTS = [
  ["Shop", "PC parts, prebuilt PCs and setup furniture"],
  ["Build", "Your own PC, with compatibility checks"],
  ["Compare", "Products side by side, spec by spec"],
  ["Track", "Every order, from pending to delivered"],
];

// The right half (desktop only): the brand on the blueprint grid.
function BrandPanel() {
  return (
    <Box
      sx={{
        display: { xs: "none", md: "flex" },
        flexDirection: "column",
        justifyContent: "center",
        p: 8,
        borderLeft: 1,
        borderColor: "divider",
        bgcolor: "background.paper",
        ...gridPattern(40),
      }}
    >
      <Logo variant="full" height={150} />

      <Typography variant="h3" sx={{ mt: 6, mb: 4, maxWidth: 420 }}>
        One account for everything you buy and build.
      </Typography>

      <Box
        sx={{
          border: 1,
          borderColor: "divider",
          borderRadius: 1,
          bgcolor: "background.paper",
          maxWidth: 440,
        }}
      >
        {POINTS.map(([key, text]) => (
          <Box
            key={key}
            sx={{
              display: "grid",
              gridTemplateColumns: "84px 1fr",
              px: 2,
              py: 1.25,
              "& + &": { borderTop: "1px dashed", borderColor: "divider" },
            }}
          >
            <MonoLabel color="primary.main">{key}</MonoLabel>
            <Typography variant="body2">{text}</Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
