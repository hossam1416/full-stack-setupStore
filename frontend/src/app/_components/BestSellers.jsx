"use client";

import { Grid } from "@mui/material";
import { useApi } from "@/hooks/useApi";
import { productService } from "@/services/productService";
import SectionHeading from "@/components/SectionHeading";
import ProductCard from "@/components/ProductCard";
import { loginHref } from "@/components/AuthGuards";
import LandingSection from "./LandingSection";
import { BEST_SELLERS } from "./content";

const COUNT = 4;

// The real top sellers from the store. Hidden while loading, on error, or if the store is empty.
export default function BestSellers() {
  const { data, loading, error } = useApi(() =>
    productService.list({ sort: "best_selling", limit: COUNT }),
  );

  if (loading || error || data.products.length === 0) return null;

  return (
    <LandingSection>
      <SectionHeading label={BEST_SELLERS.label} title={BEST_SELLERS.title} />

      <Grid container spacing={2}>
        {data.products.map((product) => (
          <Grid key={product._id} size={{ xs: 12, sm: 6, md: 3 }}>
            <ProductCard product={product} href={loginHref(`/products/${product.slug}`)} />
          </Grid>
        ))}
      </Grid>
    </LandingSection>
  );
}
