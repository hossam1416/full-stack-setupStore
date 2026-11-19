"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Box, Button, ButtonBase, Container, Skeleton, Typography } from "@mui/material";
import FavoriteBorderOutlinedIcon from "@mui/icons-material/FavoriteBorderOutlined";
import AddShoppingCartOutlinedIcon from "@mui/icons-material/AddShoppingCartOutlined";
import { useApi } from "@/hooks/useApi";
import { favoriteService } from "@/services/favoriteService";
import { useShop } from "@/context/ShopContext";
import MonoLabel from "@/components/MonoLabel";
import ProductCard from "@/components/ProductCard";
import FadeIn from "@/components/FadeIn";
import { tint } from "@/theme/patterns";

// The user's favorite products, with a filter per category and "add all to cart".
// Taking a ♥ off a card removes it from this page right away (the list follows ShopContext).
export default function FavoritesPage() {
  const { data, loading } = useApi(() => favoriteService.list());
  const { favoriteIds } = useShop();
  const [categoryId, setCategoryId] = useState(null);

  const favorites = (data ?? []).filter((p) => favoriteIds.includes(p._id));
  const categories = countByCategory(favorites);
  // If the last product of the chosen category was removed, fall back to "All"
  const activeCategory = categories.some((c) => c._id === categoryId) ? categoryId : null;
  const shown = activeCategory
    ? favorites.filter((p) => p.category?._id === activeCategory)
    : favorites;

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 2,
          mb: 3,
        }}
      >
        <Box>
          <MonoLabel color="primary.main">/ Favorites</MonoLabel>
          <Typography variant="h2" sx={{ fontSize: { xs: 30, md: 40 }, mt: 0.5 }}>
            Your favorites
          </Typography>
          {!loading && favorites.length > 0 && (
            <MonoLabel>
              {favorites.length} {favorites.length === 1 ? "product" : "products"}
            </MonoLabel>
          )}
        </Box>
        {shown.length > 0 && <AddAllToCart products={shown} />}
      </Box>

      {loading ? (
        <Grid>
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={300} />
          ))}
        </Grid>
      ) : favorites.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          {categories.length > 1 && (
            <CategoryFilter
              categories={categories}
              total={favorites.length}
              active={activeCategory}
              onChange={setCategoryId}
            />
          )}

          <Grid>
            {/* a card taken off the list fades out, the others slide into its place */}
            <AnimatePresence initial={false}>
              {shown.map((product) => (
                <motion.div
                  key={product._id}
                  layout
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.2 }}
                >
                  <ProductCard product={product} />
                </motion.div>
              ))}
            </AnimatePresence>
          </Grid>
        </>
      )}
    </Container>
  );
}

// [{ _id, name, count }] in the order the categories first appear
function countByCategory(products) {
  const map = new Map();
  for (const { category } of products) {
    if (!category) continue;
    const entry = map.get(category._id) ?? { ...category, count: 0 };
    entry.count += 1;
    map.set(category._id, entry);
  }
  return [...map.values()];
}

function Grid({ children }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" },
        gap: 2,
      }}
    >
      {children}
    </Box>
  );
}

// All (5) · Processors (2) · Graphics Cards (3)
function CategoryFilter({ categories, total, active, onChange }) {
  const options = [{ _id: null, name: "All", count: total }, ...categories];

  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 3 }}>
      {options.map((option) => {
        const selected = option._id === active;
        return (
          <ButtonBase
            key={option._id ?? "all"}
            onClick={() => onChange(option._id)}
            aria-pressed={selected}
            sx={{
              gap: 1,
              px: 1.5,
              py: 0.75,
              border: 1,
              borderRadius: 1,
              borderColor: selected ? "primary.main" : "divider",
              bgcolor: selected ? tint() : "background.paper",
              color: selected ? "primary.main" : "text.primary",
              fontSize: 14,
              fontWeight: 600,
              transition: "border-color 0.2s, background-color 0.2s",
              "&:hover": { borderColor: "primary.main" },
            }}
          >
            {option.name}
            <MonoLabel color="inherit" sx={{ fontSize: 11 }}>
              {option.count}
            </MonoLabel>
          </ButtonBase>
        );
      })}
    </Box>
  );
}

// Adds every in-stock product shown to the cart, one after another.
function AddAllToCart({ products }) {
  const { addToCart } = useShop();
  const [state, setState] = useState({ status: "idle", added: 0 });
  const available = products.filter((p) => p.stock > 0);

  async function addAll() {
    setState({ status: "adding", added: 0 });
    let added = 0;
    for (const product of available) {
      try {
        await addToCart(product._id);
        added += 1;
      } catch {
        // e.g. already as many in the cart as in stock: skip it
      }
    }
    setState({ status: "done", added });
    setTimeout(() => setState({ status: "idle", added: 0 }), 2500);
  }

  return (
    <Button
      variant="outlined"
      startIcon={<AddShoppingCartOutlinedIcon />}
      onClick={addAll}
      loading={state.status === "adding"}
      disabled={available.length === 0}
      color={state.status === "done" ? "success" : "primary"}
    >
      {state.status === "done"
        ? `Added ${state.added} to cart`
        : `Add all to cart (${available.length})`}
    </Button>
  );
}

function EmptyState() {
  return (
    <FadeIn>
      <Box
        sx={{
          py: 10,
          textAlign: "center",
          border: 1,
          borderStyle: "dashed",
          borderColor: "divider",
          borderRadius: 1,
        }}
      >
        <FavoriteBorderOutlinedIcon sx={{ fontSize: 48, color: "text.disabled", mb: 2 }} />
        <Typography variant="h5" sx={{ mb: 1 }}>
          No favorites yet
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Press ♥ on any product to keep it here for later.
        </Typography>
        <Button component={Link} href="/products" variant="contained">
          Browse the shop
        </Button>
      </Box>
    </FadeIn>
  );
}
