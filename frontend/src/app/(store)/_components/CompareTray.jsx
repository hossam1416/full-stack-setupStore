"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Box, Button, Chip, Container } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { MAX_COMPARE, useCompare } from "@/context/CompareContext";
import MonoLabel from "@/components/MonoLabel";
import { FLOATING_SHADOW } from "@/theme/patterns";

// Bar that slides up from the bottom of the store once a product is picked for comparison.
//   COMPARE 2/4  [Ryzen 7 7800X3D ✕] [Core i7-14700K ✕] [ + ] [ + ]   Clear  Compare →
// Hidden on the compare page itself.
export default function CompareTray() {
  const { items, remove, clear } = useCompare();
  const pathname = usePathname();
  // Not on the compare page itself, nor in the builder (it has its own bottom bar on phones)
  const visible = items.length > 0 && pathname !== "/compare" && !pathname.startsWith("/builder");

  return (
    <>
      {/* Empty space at the very bottom of the page, so the bar never covers the footer */}
      {visible && <Box sx={{ height: { xs: 112, sm: 64 } }} />}
      <AnimatePresence>
        {visible && (
          <Box
            component={motion.div}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            sx={{
              position: "fixed",
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: (theme) => theme.zIndex.appBar,
              borderTop: 1,
              borderColor: "divider",
              bgcolor: "rgba(var(--mui-palette-background-paperChannel) / 0.92)",
              backdropFilter: "blur(8px)",
              boxShadow: FLOATING_SHADOW,
            }}
          >
            <Container
              maxWidth="lg"
              sx={{ display: "flex", alignItems: "center", gap: 2, py: 1.5, flexWrap: "wrap" }}
            >
              <MonoLabel color="primary.main">
                Compare {items.length}/{MAX_COMPARE}
              </MonoLabel>

              <Box sx={{ display: "flex", gap: 1, flex: 1, overflowX: "auto", minWidth: 0 }}>
                <AnimatePresence initial={false}>
                  {items.map((item) => (
                    <motion.div
                      key={item._id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                    >
                      <Chip
                        label={item.name}
                        onDelete={() => remove(item._id)}
                        variant="outlined"
                        sx={{ maxWidth: 220 }}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
                {/* empty slots, so it's clear more can be added */}
                {Array.from({ length: MAX_COMPARE - items.length }, (_, i) => (
                  <Box
                    key={i}
                    sx={{
                      display: { xs: "none", sm: "block" },
                      width: 90,
                      height: 32,
                      flexShrink: 0,
                      border: 1,
                      borderStyle: "dashed",
                      borderColor: "divider",
                      borderRadius: 1,
                    }}
                  />
                ))}
              </Box>

              <Button size="small" onClick={clear} sx={{ color: "text.secondary" }}>
                Clear
              </Button>
              <Button
                component={Link}
                href={`/compare?ids=${items.map((item) => item._id).join(",")}`}
                variant="contained"
                endIcon={<ArrowForwardIcon />}
                disabled={items.length < 2}
              >
                Compare
              </Button>
            </Container>
          </Box>
        )}
      </AnimatePresence>
    </>
  );
}
