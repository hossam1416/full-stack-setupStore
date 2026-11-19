"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Box, ButtonBase, Skeleton, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useApi } from "@/hooks/useApi";
import { sectionService } from "@/services/sectionService";
import SectionHeading from "@/components/SectionHeading";
import MonoLabel from "@/components/MonoLabel";
import { ImagePlaceholder } from "@/components/CategoryIcon";
import { HAIRLINE } from "@/theme/patterns";

// Tabs for the shop sections; the chosen one shows its categories as tiles.
export default function ShopBySection() {
  const { data: sections, loading } = useApi(() => sectionService.listWithCategories());
  const [selectedId, setSelectedId] = useState(null);

  if (!loading && !sections?.length) return null;

  // Until the user clicks a tab, the first section is selected
  const selected = sections?.find((s) => s._id === selectedId) ?? sections?.[0];

  return (
    <Box component="section">
      <SectionHeading centered size="small" label="Shop" title="Shop by section" />

      {loading ? (
        <Skeleton variant="rounded" height={220} />
      ) : (
        <>
          <Tabs sections={sections} selected={selected} onSelect={setSelectedId} />

          {/* The old tiles fade out, then the new ones fade in */}
          <AnimatePresence mode="wait">
            <motion.div
              key={selected._id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <CategoryTiles categories={selected.categories} />
            </motion.div>
          </AnimatePresence>
        </>
      )}
    </Box>
  );
}

// Section names in a row; the blue underline slides to the chosen one.
function Tabs({ sections, selected, onSelect }) {
  return (
    <Box
      role="tablist"
      sx={{
        display: "flex",
        gap: 3,
        mb: 3,
        borderBottom: 1,
        borderColor: "divider",
        overflowX: "auto",
        overflowY: "hidden",
      }}
    >
      {sections.map((section) => {
        const active = section._id === selected._id;
        return (
          <ButtonBase
            key={section._id}
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(section._id)}
            sx={{
              position: "relative",
              py: 1.5,
              fontWeight: 600,
              whiteSpace: "nowrap",
              color: active ? "text.primary" : "text.secondary",
              transition: "color 0.2s",
              "&:hover": { color: "text.primary" },
            }}
          >
            {section.name}
            {active && (
              <motion.span
                layoutId="section-tab-underline"
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: 2,
                  background: "var(--mui-palette-primary-main)",
                }}
              />
            )}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

// The category's photo (set by the admin), or its icon on the grid when it has none.
// Files from public/ go through next/image (resized: the originals are large);
// a full URL from elsewhere is shown as it is.
function TilePhoto({ category }) {
  return (
    <Box
      sx={{
        position: "relative",
        aspectRatio: "16 / 9",
        overflow: "hidden",
        borderBottom: HAIRLINE,
        bgcolor: "background.default",
      }}
    >
      {category.image ? (
        <Image
          className="tile-photo"
          src={category.image}
          alt=""
          fill
          sizes="(max-width: 600px) 100vw, (max-width: 900px) 50vw, 320px"
          unoptimized={/^https?:\/\//.test(category.image)}
          style={{ objectFit: "cover", transition: "transform 0.4s" }}
        />
      ) : (
        <ImagePlaceholder category={category} iconSize={36} />
      )}
    </Box>
  );
}

// Each category of the section, linking to the shop filtered on it.
function CategoryTiles({ categories }) {
  if (!categories.length) {
    return <Typography color="text.secondary">No categories in this section yet.</Typography>;
  }

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
        gap: 2,
      }}
    >
      {categories.map((category) => (
        <Box
          key={category._id}
          component={Link}
          href={`/products?category=${category.slug}`}
          sx={{
            border: 1,
            borderColor: "divider",
            borderRadius: 1,
            overflow: "hidden",
            bgcolor: "background.paper",
            color: "text.primary",
            textDecoration: "none",
            display: "flex",
            flexDirection: "column",
            transition: "border-color 0.2s",
            "&:hover": { borderColor: "primary.main" },
            "&:hover .tile-arrow": { transform: "translateX(4px)", color: "primary.main" },
            "&:hover .tile-photo": { transform: "scale(1.05)" },
          }}
        >
          <TilePhoto category={category} />
          <Box sx={{ p: 2.5, pt: 2, display: "flex", flexDirection: "column", flex: 1 }}>
            <Typography variant="h6">{category.name}</Typography>
            {category.description && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {category.description}
              </Typography>
            )}
            <ArrowForwardIcon
              className="tile-arrow"
              sx={{
                mt: "auto",
                pt: 1,
                fontSize: 20,
                color: "text.secondary",
                transition: "transform 0.2s, color 0.2s",
              }}
            />
          </Box>
        </Box>
      ))}
    </Box>
  );
}
