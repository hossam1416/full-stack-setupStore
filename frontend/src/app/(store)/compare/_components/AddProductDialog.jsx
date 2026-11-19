"use client";

import { useEffect, useState } from "react";
import {
  Box,
  Button,
  ButtonBase,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Skeleton,
  TextField,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useApi } from "@/hooks/useApi";
import { productService } from "@/services/productService";
import { sectionService } from "@/services/sectionService";
import MonoLabel from "@/components/MonoLabel";
import CategoryIcon from "@/components/CategoryIcon";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { tint } from "@/theme/patterns";

const LIMIT = 8;

// Pick a product to compare, right from the compare page.
// - The comparison already has products: `category` is set, so it opens straight on that
//   category's products (only the same category can be compared).
// - The comparison is empty: step 1 picks a category, step 2 picks the product.
export default function AddProductDialog({ open, onClose, category: fixed, excludeIds, onPick }) {
  const [chosen, setChosen] = useState(null);
  const category = fixed ?? chosen;

  // Next time it opens, start again from step 1
  const close = () => {
    setChosen(null);
    onClose();
  };
  const pick = (product) => {
    setChosen(null);
    onPick(product);
  };

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="sm">
      <DialogTitle sx={{ pr: 6 }}>
        <MonoLabel color="primary.main">/ Add to compare</MonoLabel>
        <Typography variant="h5">{category ? category.name : "Choose a category"}</Typography>
        <IconButton
          onClick={close}
          aria-label="Close"
          sx={{ position: "absolute", top: 12, right: 12 }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        {category ? (
          <>
            {!fixed && (
              <Button
                size="small"
                startIcon={<ArrowBackIcon />}
                onClick={() => setChosen(null)}
                sx={{ mb: 1.5, ml: -1 }}
              >
                All categories
              </Button>
            )}
            {/* key: a new category starts with an empty search */}
            <ProductStep
              key={category.slug}
              category={category}
              excludeIds={excludeIds}
              onPick={pick}
            />
          </>
        ) : (
          <CategoryStep onChoose={setChosen} />
        )}
      </DialogContent>
    </Dialog>
  );
}

// Step 1: every category, grouped under its section.
function CategoryStep({ onChoose }) {
  const { data: sections, loading } = useApi(() => sectionService.listWithCategories());

  if (loading) return <Skeleton variant="rounded" height={260} />;

  return (
    <Box sx={{ display: "grid", gap: 3 }}>
      {sections.map((section) => (
        <Box key={section._id}>
          <MonoLabel color="primary.main">/ {section.name}</MonoLabel>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 1,
              mt: 1,
            }}
          >
            {section.categories.map((category) => (
              <ButtonBase
                key={category._id}
                onClick={() => onChoose(category)}
                sx={{
                  justifyContent: "flex-start",
                  gap: 1.5,
                  px: 1.5,
                  py: 1.25,
                  border: 1,
                  borderColor: "divider",
                  borderRadius: 1,
                  textAlign: "left",
                  transition: "border-color 0.2s, background-color 0.2s",
                  "&:hover": { borderColor: "primary.main", bgcolor: tint() },
                  "&:hover .go": { opacity: 1, transform: "translateX(0)" },
                }}
              >
                <CategoryIcon category={category} sx={{ color: "text.secondary", fontSize: 20 }} />
                <Typography variant="body2" fontWeight={600} sx={{ flex: 1 }}>
                  {category.name}
                </Typography>
                <ArrowForwardIcon
                  className="go"
                  sx={{
                    fontSize: 16,
                    color: "primary.main",
                    opacity: 0,
                    transform: "translateX(-4px)",
                    transition: "opacity 0.2s, transform 0.2s",
                  }}
                />
              </ButtonBase>
            ))}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

// Step 2: the category's products, with a search box.
function ProductStep({ category, excludeIds, onPick }) {
  const [text, setText] = useState("");
  const search = useDebounced(text.trim(), 250);

  const { data, loading } = useApi(
    () =>
      productService.list({ category: category.slug, search, limit: LIMIT + excludeIds.length }),
    [category.slug, search],
  );
  const products = (data?.products ?? [])
    .filter((p) => !excludeIds.includes(p._id))
    .slice(0, LIMIT);

  return (
    <>
      <TextField
        autoFocus
        size="small"
        placeholder={`Search ${category.name}`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          },
        }}
        sx={{ mb: 2 }}
      />

      <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1, overflow: "hidden" }}>
        {loading && !data ? (
          Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} variant="rectangular" height={56} />
          ))
        ) : products.length === 0 ? (
          <MonoLabel sx={{ display: "block", p: 2, textTransform: "none" }}>
            No other products found.
          </MonoLabel>
        ) : (
          products.map((product) => (
            <ButtonBase
              key={product._id}
              onClick={() => onPick(product)}
              sx={{
                width: "100%",
                display: "grid",
                gridTemplateColumns: "1fr auto",
                gap: 2,
                px: 2,
                py: 1.5,
                textAlign: "left",
                "& + &": { borderTop: 1, borderColor: "divider" },
                "&:hover": { bgcolor: tint() },
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" fontWeight={600} noWrap>
                  {product.name}
                </Typography>
                <MonoLabel>{product.brand}</MonoLabel>
              </Box>
              <Typography variant="body2" sx={{ fontFamily: FONTS.mono, alignSelf: "center" }}>
                {formatPrice(product.price)}
              </Typography>
            </ButtonBase>
          ))
        )}
      </Box>
    </>
  );
}

// The value, but only after it stopped changing for `delay` ms (search while typing).
function useDebounced(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
