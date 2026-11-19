"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Box, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useApi } from "@/hooks/useApi";
import { sectionService } from "@/services/sectionService";
import MonoLabel from "@/components/MonoLabel";
import { tint, FLOATING_SHADOW } from "@/theme/patterns";

// Wraps the "Shop" link: hovering it opens a panel under the bar with every
// section and its categories. Everything comes from the database.
// The panel is positioned against the header's toolbar, so it spans the content width.
export default function ShopMenu({ children }) {
  const [open, setOpen] = useState(false);
  const { data: sections } = useApi(() => sectionService.listWithCategories());

  return (
    <Box
      data-open={open}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      sx={{ display: "flex", height: "100%" }}
    >
      {children}

      <AnimatePresence>
        {open && sections?.length > 0 && (
          <Box
            component={motion.div}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            sx={{
              position: "absolute",
              top: "100%",
              left: 0,
              right: 0,
              // No gap under the link: the mouse moves straight into the panel without closing it
              display: "grid",
              gridTemplateColumns: `repeat(${sections.length}, 1fr) 220px`,
              border: 1,
              borderTop: 0,
              borderColor: "divider",
              borderRadius: "0 0 4px 4px",
              bgcolor: "background.paper",
              boxShadow: FLOATING_SHADOW,
              "& > * + *": { borderLeft: 1, borderColor: "divider" },
            }}
          >
            {sections.map((section) => (
              <SectionColumn key={section._id} section={section} onPick={() => setOpen(false)} />
            ))}
            <AllProducts onPick={() => setOpen(false)} />
          </Box>
        )}
      </AnimatePresence>
    </Box>
  );
}

function SectionColumn({ section, onPick }) {
  return (
    <Box sx={{ p: 3 }}>
      <MonoLabel color="primary.main">/ {section.name}</MonoLabel>
      <Box component="ul" sx={{ listStyle: "none", p: 0, m: 0, mt: 1.5 }}>
        {section.categories.map((category) => (
          <li key={category._id}>
            <Box
              component={Link}
              href={`/products?category=${category.slug}`}
              onClick={onPick}
              sx={{
                display: "block",
                py: 0.75,
                px: 1,
                mx: -1,
                borderRadius: 1,
                color: "text.secondary",
                textDecoration: "none",
                fontSize: 15,
                transition: "color 0.15s, background-color 0.15s",
                "&:hover": {
                  color: "text.primary",
                  bgcolor: tint(),
                },
              }}
            >
              {category.name}
            </Box>
          </li>
        ))}
      </Box>
    </Box>
  );
}

function AllProducts({ onPick }) {
  return (
    <Box
      component={Link}
      href="/products"
      onClick={onPick}
      sx={{
        p: 3,
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        color: "text.primary",
        textDecoration: "none",
        bgcolor: "background.default",
        "&:hover .all-arrow": { transform: "translateX(4px)" },
      }}
    >
      <Typography variant="h6">All products</Typography>
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, color: "primary.main", mt: 0.5 }}>
        <Typography variant="body2" fontWeight={600}>
          Browse the shop
        </Typography>
        <ArrowForwardIcon
          className="all-arrow"
          sx={{ fontSize: 16, transition: "transform 0.2s" }}
        />
      </Box>
    </Box>
  );
}
