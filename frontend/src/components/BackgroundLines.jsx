"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Box } from "@mui/material";

// Thin neon lines that travel across the background, like signals running along
// circuit traces: a bright head with a fading tail crosses the screen, disappears,
// and comes back a few seconds later.
// They sit under the content (zIndex -1) and never catch clicks.
// Positions are fixed (not random) so the server and the browser render the same thing.
const LINES = [
  // horizontal: `at` = distance from the top
  { dir: "x", at: "14%", length: 220, duration: 9, delay: 0, pause: 4 },
  { dir: "x", at: "38%", length: 160, duration: 12, delay: 3, pause: 6 },
  { dir: "x", at: "61%", length: 260, duration: 10, delay: 6, pause: 5 },
  { dir: "x", at: "86%", length: 180, duration: 11, delay: 1.5, pause: 7 },
  // vertical: `at` = distance from the left
  { dir: "y", at: "9%", length: 180, duration: 10, delay: 2, pause: 6 },
  { dir: "y", at: "47%", length: 140, duration: 13, delay: 7, pause: 5 },
  { dir: "y", at: "91%", length: 220, duration: 9, delay: 4.5, pause: 8 },
];

export default function BackgroundLines() {
  // Animations turned off in the OS: the lines just stay outside the screen (nothing shows)
  const reduceMotion = useReducedMotion();

  return (
    <Box
      aria-hidden
      sx={(theme) => ({
        position: "fixed",
        inset: 0,
        zIndex: -1,
        overflow: "hidden",
        pointerEvents: "none",
        opacity: 0.45,
        ...theme.applyStyles("dark", { opacity: 0.8 }),
      })}
    >
      {LINES.map((line, i) => (
        <Line key={i} {...line} still={reduceMotion} />
      ))}
    </Box>
  );
}

function Line({ dir, at, length, duration, delay, pause, still }) {
  const horizontal = dir === "x";

  return (
    <motion.div
      // from just outside one edge to just outside the other
      initial={horizontal ? { x: "-30vw" } : { y: "-30vh" }}
      animate={still ? undefined : horizontal ? { x: "110vw" } : { y: "110vh" }}
      transition={{ duration, delay, repeat: Infinity, repeatDelay: pause, ease: "linear" }}
      style={{
        position: "absolute",
        ...(horizontal
          ? { top: at, left: 0, width: length, height: 1 }
          : { left: at, top: 0, width: 1, height: length }),
        // fading tail -> bright head, with a soft glow around it
        background: `linear-gradient(${horizontal ? "to right" : "to bottom"}, transparent, var(--mui-palette-primary-main))`,
        boxShadow: "0 0 8px 1px rgba(var(--mui-palette-primary-mainChannel) / 0.6)",
      }}
    />
  );
}
