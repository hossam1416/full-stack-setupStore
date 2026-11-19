"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Box, Skeleton, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useApi } from "@/hooks/useApi";
import { productService } from "@/services/productService";
import SectionHeading from "@/components/SectionHeading";
import MonoLabel from "@/components/MonoLabel";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { tint } from "@/theme/patterns";

const COUNT = 5;

// Best sellers as a ranked table. Behind each row a bar shows its sales
// compared to the number one; the bars grow in when the table scrolls into view.
export default function TopSellers() {
  const { data, loading } = useApi(() =>
    productService.list({ sort: "best_selling", limit: COUNT }),
  );

  const products = data?.products.filter((p) => p.sold > 0) ?? [];
  if (!loading && products.length === 0) return null;

  const maxSold = products[0]?.sold ?? 1;

  return (
    <Box component="section">
      <SectionHeading centered size="small" label="Top sellers" title="What people are buying" />

      <Box
        sx={{
          border: 1,
          borderColor: "divider",
          borderRadius: 1,
          bgcolor: "background.paper",
          overflow: "hidden",
        }}
      >
        {loading
          ? Array.from({ length: COUNT }, (_, i) => (
              <Skeleton key={i} variant="rectangular" height={64} sx={{ "& + &": { mt: "1px" } }} />
            ))
          : products.map((product, i) => (
              <Row
                key={product._id}
                product={product}
                share={product.sold / maxSold}
                delay={i * 0.08}
              />
            ))}
      </Box>
    </Box>
  );
}

function Row({ product, share, delay }) {
  const reduceMotion = useReducedMotion();

  return (
    <Box
      component={Link}
      href={`/products/${product.slug}`}
      sx={{
        position: "relative",
        display: "grid",
        gridTemplateColumns: { xs: "1fr auto", sm: "1fr 110px 90px 24px" },
        alignItems: "center",
        gap: 2,
        px: { xs: 2, sm: 3 },
        py: 2,
        color: "text.primary",
        textDecoration: "none",
        "& + &": { borderTop: 1, borderColor: "divider" },
        "&:hover": { bgcolor: "action.hover" },
        "&:hover .row-arrow": { transform: "translateX(4px)", color: "primary.main" },
      }}
    >
      {/* sales bar behind the row */}
      <motion.span
        initial={{ scaleX: reduceMotion ? share : 0 }}
        whileInView={{ scaleX: share }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: "easeOut", delay }}
        style={{
          position: "absolute",
          inset: 0,
          transformOrigin: "left",
          background: tint(0.07),
          pointerEvents: "none",
        }}
      />

      <Box sx={{ minWidth: 0, position: "relative" }}>
        <Typography fontWeight={600} noWrap>
          {product.name}
        </Typography>
        <MonoLabel>{product.category?.name}</MonoLabel>
      </Box>

      <Typography sx={{ fontFamily: FONTS.mono, position: "relative", textAlign: { sm: "right" } }}>
        {formatPrice(product.price)}
      </Typography>

      <MonoLabel
        sx={{ display: { xs: "none", sm: "block" }, position: "relative", textAlign: "right" }}
      >
        {product.sold} sold
      </MonoLabel>

      <ArrowForwardIcon
        className="row-arrow"
        sx={{
          display: { xs: "none", sm: "block" },
          position: "relative",
          fontSize: 18,
          color: "text.secondary",
          transition: "transform 0.2s, color 0.2s",
        }}
      />
    </Box>
  );
}
