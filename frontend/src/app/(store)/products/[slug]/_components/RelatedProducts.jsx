"use client";

import Link from "next/link";
import { Box, Button } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useApi } from "@/hooks/useApi";
import { productService } from "@/services/productService";
import SectionHeading from "@/components/SectionHeading";
import ProductCard from "@/components/ProductCard";

const COUNT = 4;

// Other products from the same category (best sellers first). Hidden if there are none.
export default function RelatedProducts({ product }) {
  const category = product.category;
  const { data } = useApi(
    () => productService.list({ category: category.slug, sort: "best_selling", limit: COUNT + 1 }),
    [product._id],
  );

  const others = data?.products.filter((p) => p._id !== product._id).slice(0, COUNT) ?? [];
  if (others.length === 0) return null;

  return (
    <Box component="section">
      <SectionHeading
        size="small"
        label="More like this"
        title={`More ${category.name}`}
        action={
          <Button
            component={Link}
            href={`/products?category=${category.slug}`}
            size="small"
            endIcon={<ArrowForwardIcon />}
          >
            View all
          </Button>
        }
      />
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
          gap: 2,
        }}
      >
        {others.map((p) => (
          <ProductCard key={p._id} product={p} />
        ))}
      </Box>
    </Box>
  );
}
