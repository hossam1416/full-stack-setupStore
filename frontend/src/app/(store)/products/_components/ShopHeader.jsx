"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Box, ButtonBase, Typography } from "@mui/material";
import MonoLabel from "@/components/MonoLabel";
import { clearKeys } from "./useShopParams";

// Breadcrumb, title and (inside a section) the category tabs.
//   / SHOP / PC PARTS / PROCESSORS
//   Processors
//   [All] [Processors] [Graphics Cards] ...
export default function ShopHeader({ section, category, search, params, update, filterKeys }) {
  const title = search
    ? `Results for "${search}"`
    : (category?.name ?? section?.name ?? "All products");

  // Changing category also drops the filters: "Socket" means nothing for chairs.
  const selectCategory = (slug) => update({ category: slug, ...clearKeys(filterKeys) });

  return (
    <Box sx={{ mb: 3 }}>
      <Breadcrumb section={section} category={category} />
      <Typography variant="h2" sx={{ fontSize: { xs: 30, md: 40 }, mt: 0.5, mb: 2 }}>
        {title}
      </Typography>

      {section && section.categories.length > 0 && (
        <Box
          role="tablist"
          sx={{
            display: "flex",
            gap: 3,
            borderBottom: 1,
            borderColor: "divider",
            overflowX: "auto",
            overflowY: "hidden",
            scrollbarWidth: "none",
          }}
        >
          <Tab label="All" active={!params.category} onClick={() => selectCategory(null)} />
          {section.categories.map((c) => (
            <Tab
              key={c._id}
              label={c.name}
              active={params.category === c.slug}
              onClick={() => selectCategory(c.slug)}
            />
          ))}
        </Box>
      )}
    </Box>
  );
}

function Breadcrumb({ section, category }) {
  const parts = [
    { label: "Shop", href: "/products" },
    section && { label: section.name, href: `/products?section=${section.slug}` },
    category && { label: category.name },
  ].filter(Boolean);

  return (
    <Box component="nav" aria-label="Breadcrumb" sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
      {parts.map(({ label, href }, i) => (
        <MonoLabel key={label} color={href ? "text.secondary" : "primary.main"}>
          /{" "}
          {href && i < parts.length - 1 ? (
            <Box
              component={Link}
              href={href}
              sx={{
                color: "inherit",
                textDecoration: "none",
                "&:hover": { color: "primary.main" },
              }}
            >
              {label}
            </Box>
          ) : (
            label
          )}
        </MonoLabel>
      ))}
    </Box>
  );
}

// A category tab; the blue underline slides to the selected one.
function Tab({ label, active, onClick }) {
  return (
    <ButtonBase
      role="tab"
      aria-selected={active}
      onClick={onClick}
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
      {label}
      {active && (
        <motion.span
          layoutId="shop-category-underline"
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
}
