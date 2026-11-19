"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Box, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import MonoLabel from "@/components/MonoLabel";
import CaseBlueprint from "@/app/(store)/builder/manual/_components/CaseBlueprint";
import { FONTS } from "@/theme/theme";
import { tint } from "@/theme/patterns";

// The pictures on top of the two cards of /builder. Each one plays when it appears;
// the page remounts it (new key) on hover to play it again.

// A sample build, only to draw the blueprint (the specs shape the drawing)
const SAMPLE = {
  case: { _id: "case" },
  motherboard: { _id: "board", specs: { "Form Factor": "ATX" } },
  cpu: { _id: "cpu", specs: { Socket: "AM5" } },
  cooler: { _id: "cooler", specs: { Type: "Air" } },
  ram: { _id: "ram", name: "2x16GB", specs: { Capacity: 32, Type: "DDR5" } },
  gpu: { _id: "gpu", specs: { Length: 300, VRAM: 16 } },
  storage: { _id: "storage", specs: { Capacity: 2000 } },
  psu: { _id: "psu", specs: { Wattage: 750, Efficiency: "80+ Gold" } },
};
const ORDER = Object.keys(SAMPLE); // the order the parts go in

// "Build it yourself": the PC blueprint putting itself together, one part at a time
export function AssemblingPc() {
  const reduceMotion = useReducedMotion();
  const [count, setCount] = useState(reduceMotion ? ORDER.length : 0);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = setInterval(() => {
      setCount((c) => {
        if (c >= ORDER.length) clearInterval(timer);
        return Math.min(c + 1, ORDER.length);
      });
    }, 280);
    return () => clearInterval(timer);
  }, [reduceMotion]);

  const parts = Object.fromEntries(ORDER.slice(0, count).map((slot) => [slot, SAMPLE[slot]]));

  return (
    <Box sx={{ width: "100%", maxWidth: 260, mx: "auto" }}>
      <CaseBlueprint parts={parts} onPickSlot={() => {}} />
    </Box>
  );
}

const ANSWERS = ["Gaming", "Cyberpunk 2077", "1440p · 144Hz", "Budget JOD 1,200"];
const BUILDS = [
  { tier: "Budget", price: "JOD 1,050" },
  { tier: "Best", price: "JOD 1,195", best: true },
  { tier: "Premium", price: "JOD 1,320" },
];

// "Get a recommendation": a few answers come in, then three builds come out
export function QuestionsToBuilds() {
  const reduceMotion = useReducedMotion();
  const appear = (delay, from = { x: -12 }) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, ...from },
          animate: { opacity: 1, x: 0, y: 0 },
          transition: { duration: 0.35, delay },
        };

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "1fr auto 1fr",
        alignItems: "center",
        gap: { xs: 1.5, sm: 2.5 },
        width: "100%",
        maxWidth: 420,
        mx: "auto",
      }}
    >
      {/* the answers */}
      <Box sx={{ display: "grid", gap: 1 }}>
        {ANSWERS.map((answer, i) => (
          <motion.div key={answer} {...appear(i * 0.18)}>
            <Box
              sx={{
                px: 1.25,
                py: 0.75,
                border: 1,
                borderColor: "divider",
                borderRadius: 1,
                bgcolor: "background.paper",
                fontSize: 13,
                fontWeight: 600,
                whiteSpace: "nowrap",
              }}
            >
              {answer}
            </Box>
          </motion.div>
        ))}
      </Box>

      <motion.div {...appear(ANSWERS.length * 0.18)}>
        <ArrowForwardIcon sx={{ color: "primary.main" }} />
      </motion.div>

      {/* the builds */}
      <Box sx={{ display: "grid", gap: 1 }}>
        {BUILDS.map((build, i) => (
          <motion.div key={build.tier} {...appear(0.9 + i * 0.15, { y: 10 })}>
            <Box
              sx={{
                px: 1.25,
                py: 1,
                border: build.best ? 2 : 1,
                borderColor: build.best ? "primary.main" : "divider",
                borderRadius: 1,
                bgcolor: build.best ? tint(0.08) : "background.paper",
              }}
            >
              <MonoLabel
                color={build.best ? "primary.main" : "text.secondary"}
                sx={{ fontSize: 10 }}
              >
                {build.tier}
              </MonoLabel>
              <Typography sx={{ fontFamily: FONTS.mono, fontSize: 14 }}>{build.price}</Typography>
            </Box>
          </motion.div>
        ))}
      </Box>
    </Box>
  );
}
