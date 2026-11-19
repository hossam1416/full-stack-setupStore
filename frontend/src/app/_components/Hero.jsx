"use client";

import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { Box, Button, Container, Grid, Paper, Stack, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CheckIcon from "@mui/icons-material/Check";
import Logo from "@/components/Logo";
import MonoLabel from "@/components/MonoLabel";
import FadeIn from "@/components/FadeIn";
import { gridPattern, tint, FLOATING_SHADOW } from "@/theme/patterns";
import { FONTS } from "@/theme/theme";
import { HERO, EXAMPLE_BUILD } from "./content";

// Top of the landing page: logo, title, buttons, and the setup photo with a spec sheet.
export default function Hero() {
  return (
    <Box
      component="section"
      sx={{
        position: "relative",
        borderBottom: 1,
        borderColor: "divider",
        overflow: "hidden",
        // blueprint grid that fades out towards the bottom
        "&::before": {
          content: '""',
          position: "absolute",
          inset: 0,
          ...gridPattern(48),
          maskImage: "linear-gradient(to bottom, black, transparent 85%)",
          opacity: 0.6,
        },
      }}
    >
      <Container
        maxWidth="lg"
        sx={{ position: "relative", pt: { xs: 4, md: 5 }, pb: { xs: 8, md: 12 } }}
      >
        <Logo height={44} priority />

        <Grid
          container
          spacing={{ xs: 6, md: 8 }}
          alignItems="center"
          sx={{ mt: { xs: 6, md: 8 } }}
        >
          <Grid size={{ xs: 12, md: 6 }}>
            <FadeIn>
              <MonoLabel color="primary.main">{HERO.tag}</MonoLabel>
              <Typography variant="h1" sx={{ fontSize: { xs: 48, md: 76 }, mt: 2, mb: 3 }}>
                {HERO.title}
              </Typography>
              <Typography color="text.secondary" sx={{ fontSize: 18, mb: 5, maxWidth: 500 }}>
                {HERO.subtitle}
              </Typography>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <Button
                  component={Link}
                  href="/register"
                  variant="contained"
                  size="large"
                  endIcon={<ArrowForwardIcon />}
                >
                  Create account
                </Button>
                <Button component={Link} href="/login" variant="outlined" size="large">
                  Log in
                </Button>
              </Stack>
            </FadeIn>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <HeroVisual />
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}

// The setup photo, with the example build's spec sheet overlapping its lower corner.
function HeroVisual() {
  return (
    <Box sx={{ position: "relative", pb: { xs: 0, sm: 10 } }}>
      <Box
        sx={{
          position: "relative",
          aspectRatio: "4 / 3",
          border: 1,
          borderColor: "divider",
          borderRadius: 1,
          overflow: "hidden",
          ml: { sm: 6 },
        }}
      >
        <Image
          src="/images/hero-setup.jpg"
          alt="A desk setup with a custom-built PC"
          fill
          priority
          sizes="(max-width: 900px) 100vw, 50vw"
          style={{ objectFit: "cover" }}
        />
      </Box>

      <Box
        sx={{
          position: { sm: "absolute" },
          left: 0,
          bottom: 0,
          width: { xs: "100%", sm: 340 },
          mt: { xs: 2, sm: 0 },
        }}
      >
        <SpecReadout />
      </Box>
    </Box>
  );
}

const ROW_DELAY = 0.25; // seconds between two parts being "checked"

// A spec sheet of an example build. Each part gets its check mark one after another,
// like the builder verifying them, then the summary line appears.
function SpecReadout() {
  const reduceMotion = useReducedMotion();
  const { parts, power } = EXAMPLE_BUILD;
  const summaryDelay = 0.4 + parts.length * ROW_DELAY;

  const appear = (delay) =>
    reduceMotion
      ? {}
      : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { delay, duration: 0.3 } };

  return (
    <Paper
      elevation={0}
      sx={{
        border: 1,
        borderColor: "divider",
        boxShadow: FLOATING_SHADOW,
        fontFamily: FONTS.mono,
      }}
    >
      <Box
        sx={{
          px: 2,
          py: 1.25,
          borderBottom: 1,
          borderColor: "divider",
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <MonoLabel>Example build</MonoLabel>
        <MonoLabel>{parts.length} / 8 slots</MonoLabel>
      </Box>

      {parts.map(({ slot, name, spec }, i) => (
        <Box
          key={slot}
          sx={{
            display: "grid",
            gridTemplateColumns: "52px 1fr auto 20px",
            alignItems: "center",
            gap: 1,
            px: 2,
            py: 1,
            "& + &": { borderTop: "1px dashed", borderColor: "divider" },
          }}
        >
          <MonoLabel>{slot}</MonoLabel>
          <Typography variant="body2" fontWeight={600} noWrap>
            {name}
          </Typography>
          <MonoLabel sx={{ textTransform: "none" }}>{spec}</MonoLabel>
          <motion.span {...appear(0.4 + i * ROW_DELAY)} style={{ display: "flex" }}>
            <CheckIcon sx={{ fontSize: 18, color: "success.main" }} />
          </motion.span>
        </Box>
      ))}

      <motion.div {...appear(summaryDelay)}>
        <Box
          sx={{
            px: 2,
            py: 1.25,
            borderTop: 1,
            borderColor: "divider",
            display: "flex",
            justifyContent: "space-between",
            bgcolor: tint(0.08, "success"),
          }}
        >
          <MonoLabel color="success.main">All compatible</MonoLabel>
          <MonoLabel>Est. power {power}</MonoLabel>
        </Box>
      </motion.div>
    </Paper>
  );
}
