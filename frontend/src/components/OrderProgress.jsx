"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Box } from "@mui/material";
import MonoLabel from "@/components/MonoLabel";

const STEPS = ["pending", "shipped", "delivered"];

// Where an order is:  pending ─── shipped ─── delivered
// The line fills up to the current step and the current dot pulses.
// A cancelled order shows a red "Cancelled" instead.
// Used by the dashboard, the order confirmation and the orders page.
export default function OrderProgress({ status, maxWidth = 460 }) {
  const reduceMotion = useReducedMotion();

  if (status === "cancelled") return <MonoLabel color="error.main">Cancelled</MonoLabel>;

  const current = Math.max(STEPS.indexOf(status), 0);
  const filled = current / (STEPS.length - 1); // 0, 0.5 or 1

  return (
    <Box
      sx={{
        position: "relative",
        display: "flex",
        justifyContent: "space-between",
        maxWidth,
        width: "100%",
      }}
    >
      <Box sx={{ position: "absolute", top: 5, left: 6, right: 6, height: 2, bgcolor: "divider" }}>
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: filled }}
          transition={{ duration: reduceMotion ? 0 : 0.8, ease: "easeOut", delay: 0.3 }}
          style={{
            height: "100%",
            background: "var(--mui-palette-primary-main)",
            transformOrigin: "left",
          }}
        />
      </Box>

      {STEPS.map((step, i) => {
        const done = i <= current;
        return (
          <Box
            key={step}
            sx={{
              position: "relative",
              display: "flex",
              flexDirection: "column",
              alignItems: i === 0 ? "flex-start" : i === STEPS.length - 1 ? "flex-end" : "center",
              gap: 0.75,
            }}
          >
            <Box sx={{ position: "relative", width: 12, height: 12 }}>
              {i === current && !reduceMotion && (
                // soft ring that grows and fades, again and again
                <motion.span
                  animate={{ scale: [1, 2.4], opacity: [0.5, 0] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
                  style={{
                    position: "absolute",
                    inset: 0,
                    borderRadius: "50%",
                    background: "var(--mui-palette-primary-main)",
                  }}
                />
              )}
              <Box
                sx={{
                  position: "relative",
                  width: 12,
                  height: 12,
                  borderRadius: "50%",
                  border: 2,
                  borderColor: done ? "primary.main" : "divider",
                  bgcolor: done ? "primary.main" : "background.paper",
                }}
              />
            </Box>
            <MonoLabel sx={{ fontSize: 11 }} color={done ? "text.primary" : "text.secondary"}>
              {step}
            </MonoLabel>
          </Box>
        );
      })}
    </Box>
  );
}
