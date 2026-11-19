"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Box,
  Button,
  Chip,
  MenuItem,
  Pagination,
  Select,
  Skeleton,
  Typography,
} from "@mui/material";
import ProductCard from "@/components/ProductCard";
import MonoLabel from "@/components/MonoLabel";
import { formatPrice } from "@/utils/format";
import { clearKeys, readList, toggleInList } from "./useShopParams";

export const PAGE_SIZE = 12;

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "best_selling", label: "Best selling" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "name", label: "Name" },
];

// Count + sort, the active filters as removable chips, the product grid and the pages.
// `toolbarStart` is extra content for the left of the toolbar (the mobile Filters button).
export default function ProductResults({
  result,
  loading,
  params,
  update,
  filterKeys,
  toolbarStart,
}) {
  const changePage = (page) => {
    update({ page: page > 1 ? page : null });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <Box>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 2,
          mb: 2,
          flexWrap: "wrap",
        }}
      >
        {toolbarStart}
        <MonoLabel>
          {result ? `${result.total} ${result.total === 1 ? "product" : "products"}` : "…"}
        </MonoLabel>
        <Select
          size="small"
          value={params.sort ?? "newest"}
          onChange={(e) => update({ sort: e.target.value === "newest" ? null : e.target.value })}
          sx={{ ml: "auto", minWidth: 190, fontSize: 14 }}
          inputProps={{ "aria-label": "Sort products" }}
        >
          {SORTS.map((s) => (
            <MenuItem key={s.value} value={s.value}>
              {s.label}
            </MenuItem>
          ))}
        </Select>
      </Box>

      <ActiveFilters params={params} update={update} filterKeys={filterKeys} />

      {!result ? (
        <Grid>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={300} />
          ))}
        </Grid>
      ) : result.products.length === 0 ? (
        <EmptyState
          hasFilters={filterKeys.length > 0}
          onClear={() => update(clearKeys(filterKeys))}
        />
      ) : (
        // While new results load, the old ones stay, faded; then the new grid fades in.
        <Box sx={{ opacity: loading ? 0.5 : 1, transition: "opacity 0.2s" }}>
          <motion.div
            key={result.products.map((p) => p._id).join()}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            <Grid>
              {result.products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </Grid>
          </motion.div>
        </Box>
      )}

      {result?.totalPages > 1 && (
        <Box sx={{ display: "flex", justifyContent: "center", mt: 5 }}>
          <Pagination
            count={result.totalPages}
            page={result.currentPage}
            onChange={(_, page) => changePage(page)}
            shape="rounded"
            color="primary"
          />
        </Box>
      )}
    </Box>
  );
}

function Grid({ children }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" },
        gap: 2,
      }}
    >
      {children}
    </Box>
  );
}

// Every active filter as a chip; ✕ removes just that one. "Clear all" removes them all.
function ActiveFilters({ params, update, filterKeys }) {
  const chips = [];

  for (const key of filterKeys) {
    if (key === "inStock") {
      chips.push({ id: key, label: "In stock", remove: { inStock: null } });
    } else if (key === "brand" || (key.startsWith("specs.") && !/\.(min|max)$/.test(key))) {
      for (const value of readList(params[key])) {
        chips.push({
          id: `${key}=${value}`,
          label: value,
          remove: { [key]: toggleInList(params[key], value) },
        });
      }
    }
  }

  // Ranges: one chip per pair ("Price: $100 – $500", "Cores: 8 – …")
  const ranges = new Set(filterKeys.filter((k) => /(Price|\.min|\.max)$/.test(k)));
  const pairs = [
    ["Price", "minPrice", "maxPrice", formatPrice],
    ...[...ranges]
      .filter((k) => k.startsWith("specs."))
      .map((k) => k.replace(/\.(min|max)$/, ""))
      .filter((base, i, all) => all.indexOf(base) === i)
      .map((base) => [base.slice("specs.".length), `${base}.min`, `${base}.max`, (v) => v]),
  ];
  for (const [label, minKey, maxKey, format] of pairs) {
    if (!params[minKey] && !params[maxKey]) continue;
    const from = params[minKey] ? format(Number(params[minKey])) : "…";
    const to = params[maxKey] ? format(Number(params[maxKey])) : "…";
    chips.push({
      id: label,
      label: `${label}: ${from} – ${to}`,
      remove: { [minKey]: null, [maxKey]: null },
    });
  }

  return (
    <AnimatePresence initial={false}>
      {chips.length > 0 && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          style={{ overflow: "hidden" }}
        >
          <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1, pb: 2 }}>
            <AnimatePresence initial={false}>
              {chips.map((chip) => (
                <motion.div
                  key={chip.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.15 }}
                >
                  <Chip
                    label={chip.label}
                    size="small"
                    variant="outlined"
                    color="primary"
                    onDelete={() => update(chip.remove)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
            <Button size="small" onClick={() => update(clearKeys(filterKeys))}>
              Clear all
            </Button>
          </Box>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function EmptyState({ hasFilters, onClear }) {
  return (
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
      <Typography variant="h5" sx={{ mb: 1 }}>
        No products found
      </Typography>
      <Typography color="text.secondary" sx={{ mb: hasFilters ? 3 : 0 }}>
        {hasFilters ? "Try removing some filters." : "Nothing here yet."}
      </Typography>
      {hasFilters && (
        <Button variant="outlined" onClick={onClear}>
          Clear filters
        </Button>
      )}
    </Box>
  );
}
