"use client";

import { useState } from "react";
import Link from "next/link";
import { Box, Button, ButtonBase, Container, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import MonoLabel from "@/components/MonoLabel";
import { BUILDER_SLOTS } from "@/utils/builderSlots";
import { formatPrice } from "@/utils/format";
import { HAIRLINE, gridPattern } from "@/theme/patterns";
import { readDraft } from "./_components/draft";
import { AssemblingPc, QuestionsToBuilds } from "./_components/ChoiceVisuals";

const CHOICES = [
  {
    title: "Build it yourself",
    text: "Pick each part yourself, slot by slot. Only parts that fit what you already chose are shown, and the drawing fills in as you go.",
    href: "/builder/manual",
    action: "Start building",
    Visual: AssemblingPc,
  },
  {
    title: "Get a recommendation",
    text: "Tell us what you'll use it for and your budget. We pick compatible parts and show up to three builds, with why each part was chosen.",
    href: "/builder/recommend",
    action: "Answer a few questions",
    Visual: QuestionsToBuilds,
  },
];

// /builder: choose between picking the parts yourself and getting a recommendation.
export default function BuilderPage() {
  const [draft] = useState(readDraft);
  const draftParts = Object.values(draft);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <MonoLabel color="primary.main">/ PC Builder</MonoLabel>
      <Typography variant="h2" sx={{ fontSize: { xs: 30, md: 40 }, mt: 0.5, mb: 1 }}>
        Put together your PC
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4, maxWidth: 620 }}>
        Every build is checked for compatibility: sockets, memory type, case size, cooling and
        power.
      </Typography>

      {draftParts.length > 0 && (
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
            p: 2,
            mb: 3,
            border: 1,
            borderColor: "primary.main",
            borderRadius: 1,
            bgcolor: "background.paper",
          }}
        >
          <Box>
            <Typography fontWeight={600}>You have a build in progress</Typography>
            <MonoLabel sx={{ textTransform: "none" }}>
              {draftParts.length} of {BUILDER_SLOTS.length} parts ·{" "}
              {formatPrice(draftParts.reduce((sum, p) => sum + p.price, 0))}
            </MonoLabel>
          </Box>
          <Button component={Link} href="/builder/manual" variant="contained">
            Continue
          </Button>
        </Box>
      )}

      <Box sx={{ display: "grid", gridTemplateColumns: { md: "1fr 1fr" }, gap: 2 }}>
        {CHOICES.map((choice) => (
          <ChoiceCard key={choice.href} choice={choice} />
        ))}
      </Box>
    </Container>
  );
}

// A picture that plays on top (again on every hover), then the title, text and action
function ChoiceCard({ choice }) {
  const [play, setPlay] = useState(0); // a new key remounts the picture, so it plays again
  const { Visual } = choice;

  return (
    <ButtonBase
      component={Link}
      href={choice.href}
      onMouseEnter={() => setPlay((n) => n + 1)}
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
        textAlign: "left",
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        bgcolor: "background.paper",
        transition: "border-color 0.2s",
        "&:hover": { borderColor: "primary.main" },
        "&:hover .choice-action": { color: "primary.main" },
      }}
    >
      <Box
        sx={{
          height: { xs: 220, md: 260 },
          display: "grid",
          placeItems: "center",
          p: 2,
          borderBottom: HAIRLINE,
          ...gridPattern(24),
        }}
      >
        <Visual key={play} />
      </Box>
      <Box sx={{ p: { xs: 3, md: 4 }, flex: 1 }}>
        <Typography variant="h4" sx={{ fontSize: { xs: 24, md: 28 }, mb: 1.5 }}>
          {choice.title}
        </Typography>
        <Typography color="text.secondary">{choice.text}</Typography>
      </Box>
      <Box
        className="choice-action"
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          px: { xs: 3, md: 4 },
          py: 2,
          borderTop: HAIRLINE,
          fontWeight: 600,
          transition: "color 0.2s",
        }}
      >
        {choice.action}
        <ArrowForwardIcon fontSize="small" />
      </Box>
    </ButtonBase>
  );
}
