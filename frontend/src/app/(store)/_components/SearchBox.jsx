"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Box, ClickAwayListener, Dialog, IconButton, InputBase, Typography } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { productService } from "@/services/productService";
import MonoLabel from "@/components/MonoLabel";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { tint, FLOATING_SHADOW } from "@/theme/patterns";

const MIN_LENGTH = 2;
const DELAY = 300; // ms
const LIMIT = 5;

export default function SearchBox() {
  const inputRef = useRef(null);
  const [focused, setFocused] = useState(false);

  return (
    <ClickAwayListener onClickAway={() => setFocused(false)}>
      <Box sx={{ position: "relative", width: { md: 240, lg: 300 } }}>
        <SearchField
          inputRef={inputRef}
          showResults={focused}
          onFocus={() => setFocused(true)}
          onDone={() => setFocused(false)}
        />
      </Box>
    </ClickAwayListener>
  );
}

export function MobileSearch() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <IconButton onClick={() => setOpen(true)} aria-label="Search">
        <SearchIcon />
      </IconButton>
      <Dialog fullScreen open={open} onClose={() => setOpen(false)}>
        <Box sx={{ p: 2, display: "flex", gap: 1, alignItems: "flex-start" }}>
          <Box sx={{ flex: 1, position: "relative" }}>
            <SearchField autoFocus showResults onDone={() => setOpen(false)} />
          </Box>
          <IconButton onClick={() => setOpen(false)} aria-label="Close search">
            <CloseIcon />
          </IconButton>
        </Box>
      </Dialog>
    </>
  );
}

function SearchField({ inputRef, autoFocus, showResults, onFocus, onDone }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(-1);
  const { products, loading, active } = useProductSearch(query);

  function go(href) {
    router.push(href);
    setQuery("");
    setHighlight(-1);
    inputRef?.current?.blur();
    onDone();
  }

  const allResultsHref = `/products?search=${encodeURIComponent(query.trim())}`;

  function onKeyDown(e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((i) => Math.min(i + 1, products.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter" && active) {
      go(highlight >= 0 ? `/products/${products[highlight].slug}` : allResultsHref);
    } else if (e.key === "Escape") {
      inputRef?.current?.blur();
      onDone();
    }
  }

  return (
    <>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          px: 1.5,
          height: 38,
          border: 1,
          borderColor: "divider",
          borderRadius: 1,
          bgcolor: "background.default",
          transition: "border-color 0.2s",
          "&:focus-within": { borderColor: "primary.main" },
        }}
      >
        <SearchIcon sx={{ fontSize: 20, color: "text.secondary" }} />
        <InputBase
          inputRef={inputRef}
          autoFocus={autoFocus}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setHighlight(-1);
          }}
          onFocus={onFocus}
          onKeyDown={onKeyDown}
          placeholder="Search products"
          inputProps={{ "aria-label": "Search products" }}
          sx={{ flex: 1, fontSize: 14 }}
        />
      </Box>

      {showResults && active && (
        <Box
          sx={{
            position: "absolute",
            top: "calc(100% + 6px)",
            left: 0,
            right: 0,
            minWidth: 320,
            zIndex: 10,
            border: 1,
            borderColor: "divider",
            borderRadius: 1,
            bgcolor: "background.paper",
            boxShadow: FLOATING_SHADOW,
            overflow: "hidden",
          }}
        >
          {loading && <MonoLabel sx={{ display: "block", p: 2 }}>Searching...</MonoLabel>}
          {!loading && products.length === 0 && (
            <MonoLabel sx={{ display: "block", p: 2, textTransform: "none" }}>
              No products match &quot;{query.trim()}&quot;
            </MonoLabel>
          )}
          {!loading &&
            products.map((product, i) => (
              <ResultRow
                key={product._id}
                product={product}
                index={i}
                highlighted={i === highlight}
                onHover={() => setHighlight(i)}
                onPick={() => go(`/products/${product.slug}`)}
              />
            ))}
          {!loading && products.length > 0 && (
            <Box
              component="button"
              onClick={() => go(allResultsHref)}
              sx={{
                all: "unset",
                boxSizing: "border-box",
                width: "100%",
                display: "flex",
                alignItems: "center",
                gap: 0.5,
                px: 2,
                py: 1.25,
                cursor: "pointer",
                borderTop: 1,
                borderColor: "divider",
                color: "primary.main",
                fontSize: 14,
                fontWeight: 600,
                "&:hover": { bgcolor: "action.hover" },
              }}
            >
              See all results <ArrowForwardIcon sx={{ fontSize: 16 }} />
            </Box>
          )}
        </Box>
      )}
    </>
  );
}

function ResultRow({ product, index, highlighted, onHover, onPick }) {
  return (
    <Box
      component={motion.button}
      initial={{ opacity: 0, x: -4 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.03, duration: 0.15 }}
      onMouseEnter={onHover}
      onClick={onPick}
      sx={{
        all: "unset",
        boxSizing: "border-box",
        width: "100%",
        display: "grid",
        gridTemplateColumns: "1fr auto",
        gap: 2,
        px: 2,
        py: 1.25,
        cursor: "pointer",
        bgcolor: highlighted ? tint() : "transparent",
        boxShadow: highlighted ? "inset 2px 0 0 var(--mui-palette-primary-main)" : "none",
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" fontWeight={600} noWrap>
          {product.name}
        </Typography>
        <MonoLabel>{product.category?.name}</MonoLabel>
      </Box>
      <Typography variant="body2" sx={{ fontFamily: FONTS.mono, alignSelf: "center" }}>
        {formatPrice(product.price)}
      </Typography>
    </Box>
  );
}

// wait until the user stops typing, and ignore old results
function useProductSearch(query) {
  const [result, setResult] = useState({ query: "", products: [] });
  const trimmed = query.trim();
  const active = trimmed.length >= MIN_LENGTH;

  useEffect(() => {
    if (trimmed.length < MIN_LENGTH) return;
    const timer = setTimeout(() => {
      productService
        .list({ search: trimmed, limit: LIMIT })
        .then((data) => setResult({ query: trimmed, products: data.products }))
        .catch(() => setResult({ query: trimmed, products: [] }));
    }, DELAY);
    return () => clearTimeout(timer);
  }, [trimmed]);

  const ready = result.query === trimmed;
  return { active, loading: active && !ready, products: active && ready ? result.products : [] };
}
