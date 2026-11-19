"use client";

import { useRef } from "react";
import { Box, IconButton, Skeleton } from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { useApi } from "@/hooks/useApi";
import { productService } from "@/services/productService";
import SectionHeading from "@/components/SectionHeading";
import ProductCard from "@/components/ProductCard";

const COUNT = 8;
const CARD_WIDTH = 260;
const GAP = 16;

// The newest products in a row you can swipe; each swipe stops exactly on a card (scroll snap).
export default function NewArrivals() {
  const { data, loading } = useApi(() => productService.list({ sort: "newest", limit: COUNT }));
  const railRef = useRef(null);

  if (!loading && !data?.products.length) return null;

  const scroll = (direction) =>
    railRef.current?.scrollBy({ left: direction * (CARD_WIDTH + GAP) * 2, behavior: "smooth" });

  return (
    <Box component="section">
      <SectionHeading
        centered
        size="small"
        label="New"
        title="Just arrived"
        action={
          <Box sx={{ display: "flex", gap: 0.5 }}>
            <IconButton
              size="small"
              onClick={() => scroll(-1)}
              aria-label="Scroll left"
              sx={{ border: 1, borderColor: "divider" }}
            >
              <ChevronLeftIcon fontSize="small" />
            </IconButton>
            <IconButton
              size="small"
              onClick={() => scroll(1)}
              aria-label="Scroll right"
              sx={{ border: 1, borderColor: "divider" }}
            >
              <ChevronRightIcon fontSize="small" />
            </IconButton>
          </Box>
        }
      />

      <Box
        ref={railRef}
        sx={{
          display: "grid",
          gridAutoFlow: "column",
          gridAutoColumns: CARD_WIDTH,
          gap: `${GAP}px`,
          overflowX: "auto",
          scrollSnapType: "x mandatory",
          pb: 1,
          scrollbarWidth: "none", // the arrows replace the scrollbar
          "&::-webkit-scrollbar": { display: "none" },
          "& > *": { scrollSnapAlign: "start" },
        }}
      >
        {loading
          ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} variant="rounded" height={300} />)
          : data.products.map((product) => <ProductCard key={product._id} product={product} />)}
      </Box>
    </Box>
  );
}
