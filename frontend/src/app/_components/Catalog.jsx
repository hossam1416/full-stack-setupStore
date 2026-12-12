"use client";

import Link from "next/link";
import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  CardMedia,
  Grid,
  Skeleton,
  Typography,
} from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useApi } from "@/hooks/useApi";
import { sectionService } from "@/services/sectionService";
import { productService } from "@/services/productService";
import SectionHeading from "@/components/SectionHeading";
import MonoLabel from "@/components/MonoLabel";
import { loginHref } from "@/components/AuthGuards";
import LandingSection from "./LandingSection";
import { CATALOG } from "./content";
import { tilePhotoStyle } from "@/theme/patterns";

// Everything here comes from the database: what the admin added is what visitors see.
async function loadCatalog() {
  const [sections, products] = await Promise.all([
    sectionService.listWithCategories(),
    productService.list({ limit: 1 }), // only the `total` is needed
  ]);
  const categoryCount = sections.reduce((sum, s) => sum + s.categories.length, 0);

  return { sections, summary: `${products.total} products in ${categoryCount} categories.` };
}

// The shop sections (PC Parts, Furniture...) with their categories.
export default function Catalog() {
  const { data, loading, error } = useApi(loadCatalog);

  // Nothing to show yet (empty store or API down): skip the whole section.
  if (error || (!loading && data.sections.length === 0)) return null;

  return (
    <LandingSection tinted>
      <SectionHeading label={CATALOG.label} title={CATALOG.title} subtitle={data?.summary} />

      <Grid container spacing={2}>
        {loading
          ? [0, 1, 2].map((i) => (
              <Grid key={i} size={{ xs: 12, sm: 6, md: 4 }}>
                <Skeleton variant="rounded" height={280} />
              </Grid>
            ))
          : data.sections.map((section) => (
              <Grid key={section._id} size={{ xs: 12, sm: 6, md: 4 }}>
                <SectionCard section={section} />
              </Grid>
            ))}
      </Grid>
    </LandingSection>
  );
}

const MAX_CATEGORIES = 6;

// One shop section with the list of its categories.
// Visitors must log in to shop, so the card leads to login and then to that section.
function SectionCard({ section }) {
  const { name, slug, description, image, categories } = section;
  const extra = categories.length - MAX_CATEGORIES;

  return (
    <Card sx={{ height: "100%", "&:hover": { borderColor: "primary.main" } }}>
      <CardActionArea
        component={Link}
        href={loginHref(`/products?section=${slug}`)}
        sx={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "stretch" }}
      >
        <Box sx={{ position: "relative", height: 150, borderBottom: 1, borderColor: "divider" }}>
          {image ? (
            <CardMedia
              component="img"
              image={image}
              alt=""
              sx={{ height: "100%", ...tilePhotoStyle(image) }}
            />
          ) : (
            <Box sx={{ height: "100%", bgcolor: "background.default" }} />
          )}
        </Box>

        <CardContent sx={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <Typography variant="h5">{name}</Typography>
          {description && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {description}
            </Typography>
          )}

          <Box component="ul" sx={{ listStyle: "none", p: 0, m: 0, mt: 2, mb: 3 }}>
            {categories.slice(0, MAX_CATEGORIES).map((category) => (
              <Box component="li" key={category._id} sx={{ py: 0.25 }}>
                <MonoLabel sx={{ textTransform: "none" }}>— {category.name}</MonoLabel>
              </Box>
            ))}
            {extra > 0 && (
              <Box component="li" sx={{ py: 0.25 }}>
                <MonoLabel sx={{ textTransform: "none" }}>+ {extra} more</MonoLabel>
              </Box>
            )}
          </Box>

          <Box
            sx={{
              mt: "auto",
              display: "flex",
              alignItems: "center",
              gap: 0.5,
              color: "primary.main",
            }}
          >
            <Typography variant="body2" fontWeight={600}>
              Browse
            </Typography>
            <ArrowForwardIcon sx={{ fontSize: 16 }} />
          </Box>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
