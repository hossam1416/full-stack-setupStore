"use client";

import { motion } from "framer-motion";
import { Box, Typography } from "@mui/material";
import CheckIcon from "@mui/icons-material/Check";
import SectionHeading from "@/components/SectionHeading";
import MonoLabel from "@/components/MonoLabel";
import { HAIRLINE, tint } from "@/theme/patterns";
import LandingSection from "./LandingSection";
import { BUILDER, COMPATIBILITY_CHECKS, RECOMMENDATION_TIERS } from "./content";

// The two PC builder modes as halves of one framed panel (stacked on phones).
export default function Builder() {
  return (
    <LandingSection>
      <SectionHeading label={BUILDER.label} title={BUILDER.title} />

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { md: "1fr 1fr" },
          border: 1,
          borderColor: "divider",
          borderRadius: 1,
          bgcolor: "background.paper",
          "& > * + *": {
            borderTop: { xs: HAIRLINE, md: "none" },
            borderLeft: { md: HAIRLINE },
          },
        }}
      >
        {BUILDER.modes.map((mode) => (
          <ModePanel key={mode.code} {...mode} />
        ))}
      </Box>
    </LandingSection>
  );
}

const PREVIEWS = { checks: ChecksPreview, tiers: TiersPreview };

// One mode: code, title, text and a small mock of what the user will see.
function ModePanel({ code, title, text, preview }) {
  const Preview = PREVIEWS[preview];

  return (
    <Box sx={{ p: { xs: 3, md: 5 }, display: "flex", flexDirection: "column" }}>
      <MonoLabel color="primary.main">{code}</MonoLabel>
      <Typography variant="h4" sx={{ mt: 1, mb: 1.5 }}>
        {title}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4, maxWidth: 440 }}>
        {text}
      </Typography>
      <Box sx={{ mt: "auto" }}>
        <Preview />
      </Box>
    </Box>
  );
}

// Mode A preview: the compatibility list, each line gets its check mark in turn
// when the panel scrolls into view.
function ChecksPreview() {
  return (
    <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1 }}>
      {COMPATIBILITY_CHECKS.map((check, i) => (
        <Box
          key={check}
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            px: 2,
            py: 1.25,
            "& + &": { borderTop: "1px dashed", borderColor: "divider" },
          }}
        >
          <MonoLabel sx={{ textTransform: "none" }}>{check}</MonoLabel>
          <motion.span
            initial={{ opacity: 0, scale: 0.5 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 + i * 0.25, duration: 0.25 }}
            style={{ display: "flex" }}
          >
            <CheckIcon sx={{ fontSize: 18, color: "success.main" }} />
          </motion.span>
        </Box>
      ))}
    </Box>
  );
}

// Mode B preview: the three recommended builds, the middle one highlighted.
function TiersPreview() {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1 }}>
      {RECOMMENDATION_TIERS.map(({ label, note, featured }) => (
        <Box
          key={label}
          sx={{
            p: 1.5,
            borderRadius: 1,
            border: 1,
            borderColor: featured ? "primary.main" : "divider",
            bgcolor: featured ? tint() : "transparent",
          }}
        >
          <Typography
            variant="body2"
            fontWeight={700}
            color={featured ? "primary.main" : "text.primary"}
          >
            {label}
          </Typography>
          <MonoLabel sx={{ textTransform: "none" }}>{note}</MonoLabel>
        </Box>
      ))}
    </Box>
  );
}
