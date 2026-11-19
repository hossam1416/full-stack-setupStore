"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Box, Button, Container, Skeleton, Stack, Typography } from "@mui/material";
import { useApi } from "@/hooks/useApi";
import { productService } from "@/services/productService";
import { sectionService } from "@/services/sectionService";
import FadeIn from "@/components/FadeIn";
import MonoLabel from "@/components/MonoLabel";
import Gallery from "./_components/Gallery";
import BuyBox from "./_components/BuyBox";
import SpecsTable from "./_components/SpecsTable";
import RelatedProducts from "./_components/RelatedProducts";

// One product: photos + buy box, then its specs, then more from the same category.
export default function ProductPage() {
  const { slug } = useParams();
  const { data: product, loading, error } = useApi(() => productService.get(slug), [slug]);

  if (error) return <NotFound />;

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      {loading || !product ? (
        <LoadingState />
      ) : (
        <Stack spacing={{ xs: 6, md: 8 }}>
          <FadeIn>
            <Breadcrumb product={product} />
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { md: "1.1fr 1fr" },
                gap: { xs: 4, md: 6 },
                alignItems: "start",
                mt: 2,
              }}
            >
              <Gallery images={product.images} name={product.name} category={product.category} />
              <BuyBox product={product} />
            </Box>
          </FadeIn>

          <FadeIn delay={0.1}>
            <SpecsTable product={product} />
          </FadeIn>

          <RelatedProducts product={product} />
        </Stack>
      )}
    </Container>
  );
}

// / SHOP / PC PARTS / PROCESSORS  (the product's own name is the page title)
function Breadcrumb({ product }) {
  const { data: sections } = useApi(() => sectionService.listWithCategories());
  const category = product.category;
  const section = sections?.find((s) => s._id === category?.section);

  const parts = [
    { label: "Shop", href: "/products" },
    section && { label: section.name, href: `/products?section=${section.slug}` },
    category && { label: category.name, href: `/products?category=${category.slug}` },
  ].filter(Boolean);

  return (
    <Box component="nav" aria-label="Breadcrumb" sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
      {parts.map(({ label, href }) => (
        <MonoLabel key={label}>
          /{" "}
          <Box
            component={Link}
            href={href}
            sx={{ color: "inherit", textDecoration: "none", "&:hover": { color: "primary.main" } }}
          >
            {label}
          </Box>
        </MonoLabel>
      ))}
    </Box>
  );
}

function LoadingState() {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: { md: "1.1fr 1fr" }, gap: 6, mt: 4 }}>
      <Skeleton variant="rounded" sx={{ aspectRatio: "4 / 3", height: "auto" }} />
      <Box>
        <Skeleton width="40%" />
        <Skeleton variant="text" sx={{ fontSize: 36 }} />
        <Skeleton height={80} />
        <Skeleton variant="rounded" height={56} sx={{ mt: 3 }} />
      </Box>
    </Box>
  );
}

function NotFound() {
  return (
    <Container maxWidth="sm" sx={{ py: 12, textAlign: "center" }}>
      <MonoLabel color="primary.main">/ 404</MonoLabel>
      <Typography variant="h3" sx={{ mt: 1, mb: 2 }}>
        Product not found
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        It may have been removed, or the link is wrong.
      </Typography>
      <Button component={Link} href="/products" variant="contained">
        Back to the shop
      </Button>
    </Container>
  );
}
