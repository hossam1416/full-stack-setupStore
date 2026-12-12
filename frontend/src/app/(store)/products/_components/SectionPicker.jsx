"use client";

import Link from "next/link";
import { Box, Card, CardActionArea, CardMedia, Skeleton, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useApi } from "@/hooks/useApi";
import { sectionService } from "@/services/sectionService";
import FadeIn from "@/components/FadeIn";
import MonoLabel from "@/components/MonoLabel";
import { tilePhotoStyle } from "@/theme/patterns";

// The first screen of the shop: one big card per section, then a link to everything.
export default function SectionPicker() {
  const { data: sections, loading } = useApi(() => sectionService.listWithCategories());

  return (
    <Box>
      <MonoLabel color="primary.main">/ Shop</MonoLabel>
      <Typography variant="h2" sx={{ fontSize: { xs: 32, md: 44 }, mt: 0.5, mb: 1 }}>
        What are you shopping for?
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 5 }}>
        Pick a section to see its products and filters.
      </Typography>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
          gap: 2,
        }}
      >
        {loading
          ? [0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={340} />)
          : sections.map((section, i) => (
              <FadeIn key={section._id} delay={i * 0.1} style={{ height: "100%" }}>
                <SectionCard section={section} />
              </FadeIn>
            ))}
      </Box>

      <Box
        component={Link}
        href="/products?view=all"
        sx={{
          display: "inline-flex",
          alignItems: "center",
          gap: 0.5,
          mt: 4,
          color: "primary.main",
          fontWeight: 600,
          textDecoration: "none",
          "&:hover svg": { transform: "translateX(4px)" },
        }}
      >
        Browse all products
        <ArrowForwardIcon sx={{ fontSize: 18, transition: "transform 0.2s" }} />
      </Box>
    </Box>
  );
}

function SectionCard({ section }) {
  const { name, slug, description, image, categories } = section;

  return (
    <Card
      sx={{
        height: "100%",
        "&:hover": { borderColor: "primary.main" },
        "&:hover img": { transform: "scale(1.04)" },
        "&:hover .go": { transform: "translateX(4px)" },
      }}
    >
      <CardActionArea
        component={Link}
        href={`/products?section=${slug}`}
        sx={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "stretch" }}
      >
        <Box
          sx={{
            position: "relative",
            height: 200,
            overflow: "hidden",
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          {image ? (
            <CardMedia
              component="img"
              image={image}
              alt=""
              sx={{ height: "100%", ...tilePhotoStyle(image), transition: "transform 0.4s" }}
            />
          ) : (
            <Box sx={{ height: "100%", bgcolor: "background.default" }} />
          )}
        </Box>

        <Box sx={{ p: 3, flex: 1, display: "flex", flexDirection: "column" }}>
          <Typography variant="h4">{name}</Typography>
          {description && (
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              {description}
            </Typography>
          )}
          <Box
            sx={{
              mt: "auto",
              pt: 3,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <MonoLabel>
              {categories.length} {categories.length === 1 ? "category" : "categories"}
            </MonoLabel>
            <ArrowForwardIcon
              className="go"
              sx={{ color: "primary.main", transition: "transform 0.2s" }}
            />
          </Box>
        </Box>
      </CardActionArea>
    </Card>
  );
}
