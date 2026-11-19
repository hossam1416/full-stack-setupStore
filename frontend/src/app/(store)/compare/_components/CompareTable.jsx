"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Box, Button, ButtonBase, IconButton, Tooltip, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import CheckIcon from "@mui/icons-material/Check";
import { useShop } from "@/context/ShopContext";
import { MAX_COMPARE } from "@/context/CompareContext";
import MonoLabel from "@/components/MonoLabel";
import { ImagePlaceholder } from "@/components/CategoryIcon";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { tint } from "@/theme/patterns";

const LABEL_WIDTH = 170;
const COLUMN_WIDTH = 200; // minimum; columns grow to fill the page
const HIDDEN_SPECS = ["Performance Score"]; // internal builder number

// The comparison: one column per product, one row per spec.
// In rows that can be ranked (price, cores, power...) the best value is green with ▲,
// using each spec's `compare` setting ("higher" or "lower" is better).
export default function CompareTable({ products, differencesOnly, onRemove, onAdd }) {
  const rows = buildRows(products);
  const visibleRows = differencesOnly ? rows.filter((row) => !row.allSame) : rows;
  const wins = products.map((_, i) => rows.filter((row) => row.winners.includes(i)).length);
  const canAdd = products.length < MAX_COMPARE;

  const columns = `${LABEL_WIDTH}px repeat(${products.length}, minmax(${COLUMN_WIDTH}px, 1fr))${
    canAdd ? ` ${COLUMN_WIDTH}px` : ""
  }`;

  return (
    // Phones scroll the table sideways; the spec names stay pinned on the left
    <Box
      sx={{ overflowX: { xs: "auto", md: "visible" }, mx: { xs: -2, sm: 0 }, px: { xs: 2, sm: 0 } }}
    >
      <Box sx={{ minWidth: LABEL_WIDTH + (products.length + (canAdd ? 1 : 0)) * COLUMN_WIDTH }}>
        {/* Product headers stay at the top while scrolling down (desktop) */}
        <Row columns={columns} sticky>
          <LabelCell />
          {products.map((product) => (
            <ProductHeader key={product._id} product={product} onRemove={onRemove} />
          ))}
          {canAdd && <AddCell onAdd={onAdd} />}
        </Row>

        <AnimatePresence initial={false}>
          {visibleRows.map((row) => (
            <motion.div
              key={row.label}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              style={{ overflow: "hidden" }}
            >
              <Row columns={columns}>
                <LabelCell>{row.label}</LabelCell>
                {products.map((product, i) => (
                  <ValueCell key={product._id} winner={row.winners.includes(i)}>
                    {row.values[i] || "—"}
                  </ValueCell>
                ))}
                {canAdd && <Box />}
              </Row>
            </motion.div>
          ))}
        </AnimatePresence>

        <Row columns={columns}>
          <LabelCell>Summary</LabelCell>
          {products.map((product, i) => (
            <motion.div key={product._id} layout style={{ padding: 16 }}>
              <MonoLabel color={wins[i] > 0 ? "success.main" : "text.secondary"}>
                Best in {wins[i]} {wins[i] === 1 ? "spec" : "specs"}
              </MonoLabel>
              <Box sx={{ mt: 1.5 }}>
                <AddToCart product={product} />
              </Box>
            </motion.div>
          ))}
          {canAdd && <Box />}
        </Row>
      </Box>
    </Box>
  );
}

// Every row: { label, values: [text per product], winners: [indexes], allSame }
function buildRows(products) {
  const specs = (products[0]?.category?.specifications ?? []).filter(
    (spec) => !HIDDEN_SPECS.includes(spec.name),
  );

  const rows = [
    {
      label: "Price",
      values: products.map((p) => formatPrice(p.price)),
      numbers: products.map((p) => p.price),
      better: "lower",
    },
    { label: "Brand", values: products.map((p) => p.brand ?? "") },
    {
      label: "Availability",
      values: products.map((p) => (p.stock > 0 ? `In stock (${p.stock})` : "Out of stock")),
    },
    ...specs.map((spec) => ({
      label: spec.unit ? `${spec.name} (${spec.unit})` : spec.name,
      values: products.map((p) => formatSpec(p.specs?.[spec.name])),
      numbers: spec.type === "number" ? products.map((p) => p.specs?.[spec.name]) : null,
      better: spec.compare,
    })),
  ];

  return rows
    .map((row) => ({
      ...row,
      winners: findWinners(row.numbers, row.better),
      allSame: new Set(row.values).size === 1,
    }))
    .filter((row) => row.values.some(Boolean)); // skip specs nobody filled in
}

// Indexes of the best value(s). No winner when fewer than 2 products have a number,
// or when they are all equal.
function findWinners(numbers, better) {
  if (!numbers || !["higher", "lower"].includes(better)) return [];
  const valid = numbers.filter((n) => typeof n === "number");
  if (valid.length < 2) return [];
  const best = better === "higher" ? Math.max(...valid) : Math.min(...valid);
  if (valid.every((n) => n === best)) return [];
  return numbers.map((n, i) => (n === best ? i : -1)).filter((i) => i >= 0);
}

const formatSpec = (value) =>
  value === undefined || value === null
    ? ""
    : Array.isArray(value)
      ? value.join(", ")
      : String(value);

function Row({ columns, sticky = false, children }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: columns,
        borderBottom: 1,
        borderColor: "divider",
        bgcolor: "background.paper",
        ...(sticky && { position: { md: "sticky" }, top: { md: 64 }, zIndex: 2 }),
      }}
    >
      {children}
    </Box>
  );
}

// The spec name column, pinned while the table scrolls sideways on phones.
function LabelCell({ children }) {
  return (
    <Box
      sx={{
        position: "sticky",
        left: 0,
        zIndex: 1,
        bgcolor: "background.paper",
        borderRight: 1,
        borderColor: "divider",
        px: 2,
        py: 1.5,
        display: "flex",
        alignItems: "center",
      }}
    >
      {children && <MonoLabel>{children}</MonoLabel>}
    </Box>
  );
}

function ValueCell({ winner, children }) {
  return (
    <motion.div layout style={{ display: "flex", alignItems: "center" }}>
      <Box
        sx={{
          width: "100%",
          height: "100%",
          px: 2,
          py: 1.5,
          fontFamily: FONTS.mono,
          fontSize: 14,
          transition: "background-color 0.3s, color 0.3s",
          color: winner ? "success.main" : "text.primary",
          fontWeight: winner ? 600 : 400,
          bgcolor: winner ? tint(0.08, "success") : "transparent",
        }}
      >
        {children}
        {winner && " ▲"}
      </Box>
    </motion.div>
  );
}

// Product photo + name (links to its page) + ✕ to remove it from the comparison.
function ProductHeader({ product, onRemove }) {
  const image = product.images?.[0];

  return (
    <motion.div layout style={{ position: "relative", padding: 16 }}>
      <Tooltip title="Remove">
        <IconButton
          size="small"
          onClick={() => onRemove(product._id)}
          aria-label={`Remove ${product.name}`}
          sx={{ position: "absolute", top: 8, right: 8, zIndex: 1, bgcolor: "background.paper" }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Box
        sx={{
          aspectRatio: "16 / 10",
          border: 1,
          borderColor: "divider",
          borderRadius: 1,
          overflow: "hidden",
          mb: 1.5,
        }}
      >
        {image ? (
          <Box
            component="img"
            src={image}
            alt=""
            sx={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <ImagePlaceholder category={product.category} iconSize={36} />
        )}
      </Box>
      <Typography
        component={Link}
        href={`/products/${product.slug}`}
        fontWeight={600}
        sx={{ color: "text.primary", textDecoration: "none", "&:hover": { color: "primary.main" } }}
      >
        {product.name}
      </Typography>
    </motion.div>
  );
}

function AddCell({ onAdd }) {
  return (
    <Box sx={{ p: 2 }}>
      <ButtonBase
        onClick={onAdd}
        sx={{
          width: "100%",
          height: "100%",
          minHeight: 160,
          flexDirection: "column",
          gap: 1,
          border: 1,
          borderStyle: "dashed",
          borderColor: "divider",
          borderRadius: 1,
          color: "text.secondary",
          transition: "border-color 0.2s, color 0.2s",
          "&:hover": { borderColor: "primary.main", color: "primary.main" },
        }}
      >
        <AddIcon />
        <MonoLabel color="inherit">Add product</MonoLabel>
      </ButtonBase>
    </Box>
  );
}

function AddToCart({ product }) {
  const { addToCart } = useShop();
  const [state, setState] = useState("idle");

  async function add() {
    setState("adding");
    try {
      await addToCart(product._id);
      setState("added");
    } catch {
      setState("error");
    }
    setTimeout(() => setState("idle"), 1800);
  }

  return (
    <Button
      size="small"
      variant={state === "added" ? "contained" : "outlined"}
      color={state === "added" ? "success" : state === "error" ? "error" : "primary"}
      onClick={add}
      loading={state === "adding"}
      disabled={product.stock === 0}
      startIcon={state === "added" ? <CheckIcon /> : null}
      fullWidth
    >
      {product.stock === 0
        ? "Out of stock"
        : state === "added"
          ? "Added"
          : state === "error"
            ? "Failed"
            : "Add to cart"}
    </Button>
  );
}
