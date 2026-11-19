"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Box, ButtonBase } from "@mui/material";
import { ImagePlaceholder } from "@/components/CategoryIcon";

// The product photos: a big one, and thumbnails under it when there are several.
// Switching photo cross-fades. No photos -> the category icon on the blueprint grid.
export default function Gallery({ images, name, category }) {
  const [current, setCurrent] = useState(0);
  const src = images[current];

  return (
    <Box>
      <Box
        sx={{
          position: "relative",
          aspectRatio: "4 / 3",
          border: 1,
          borderColor: "divider",
          borderRadius: 1,
          overflow: "hidden",
          bgcolor: "background.paper",
        }}
      >
        {src ? (
          <AnimatePresence initial={false}>
            <motion.img
              key={src}
              src={src}
              alt={name}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "contain",
              }}
            />
          </AnimatePresence>
        ) : (
          <ImagePlaceholder category={category} iconSize={96} />
        )}
      </Box>

      {images.length > 1 && (
        <Box sx={{ display: "flex", gap: 1, mt: 1.5, overflowX: "auto" }}>
          {images.map((image, i) => (
            <ButtonBase
              key={image}
              onClick={() => setCurrent(i)}
              aria-label={`Photo ${i + 1}`}
              sx={{
                flex: "0 0 72px",
                height: 72,
                border: 2,
                borderColor: i === current ? "primary.main" : "divider",
                borderRadius: 1,
                overflow: "hidden",
                opacity: i === current ? 1 : 0.7,
                transition: "opacity 0.2s, border-color 0.2s",
                "&:hover": { opacity: 1 },
              }}
            >
              <Box
                component="img"
                src={image}
                alt=""
                sx={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </ButtonBase>
          ))}
        </Box>
      )}
    </Box>
  );
}
