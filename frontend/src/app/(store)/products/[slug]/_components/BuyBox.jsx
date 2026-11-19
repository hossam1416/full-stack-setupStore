"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Alert, Box, Button, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import CheckIcon from "@mui/icons-material/Check";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderOutlinedIcon from "@mui/icons-material/FavoriteBorderOutlined";
import BuildOutlinedIcon from "@mui/icons-material/BuildOutlined";
import { useShop } from "@/context/ShopContext";
import MonoLabel from "@/components/MonoLabel";
import CompareToggle from "@/components/CompareToggle";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { HAIRLINE } from "@/theme/patterns";

const LOW_STOCK = 5; // "Only 3 left" below this

// Right side of the product page: name, price, stock, quantity, add to cart, ♥, compare.
export default function BuyBox({ product }) {
  const { addToCart, isFavorite, toggleFavorite } = useShop();
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState({ state: "idle", message: "" });

  const inStock = product.stock > 0;
  const favorite = isFavorite(product._id);

  async function add() {
    setStatus({ state: "adding", message: "" });
    try {
      await addToCart(product._id, quantity);
      setStatus({ state: "added", message: "" });
      setTimeout(() => setStatus({ state: "idle", message: "" }), 2000);
    } catch (error) {
      setStatus({ state: "error", message: error.message });
    }
  }

  return (
    <Box>
      <MonoLabel>{[product.brand, product.category?.name].filter(Boolean).join(" / ")}</MonoLabel>
      <Typography variant="h3" component="h1" sx={{ fontSize: { xs: 28, md: 36 }, mt: 1, mb: 2 }}>
        {product.name}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        {product.description}
      </Typography>

      <Box sx={{ borderTop: HAIRLINE, borderBottom: HAIRLINE, py: 2.5, mb: 3 }}>
        <Typography sx={{ fontFamily: FONTS.mono, fontSize: 32, fontWeight: 500 }}>
          {formatPrice(product.price)}
        </Typography>
        <StockLine stock={product.stock} />
      </Box>

      {status.state === "error" && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {status.message}
        </Alert>
      )}

      <Stack direction="row" spacing={1.5} sx={{ mb: 2 }}>
        <QuantityStepper
          value={quantity}
          max={product.stock}
          onChange={setQuantity}
          disabled={!inStock}
        />
        <Button
          variant="contained"
          size="large"
          onClick={add}
          disabled={!inStock}
          loading={status.state === "adding"}
          color={status.state === "added" ? "success" : "primary"}
          startIcon={status.state === "added" ? <CheckIcon /> : null}
          sx={{ flex: 1 }}
        >
          {!inStock ? "Out of stock" : status.state === "added" ? "Added to cart" : "Add to cart"}
        </Button>
        <Tooltip title={favorite ? "Remove from favorites" : "Add to favorites"}>
          <IconButton
            onClick={() => toggleFavorite(product._id).catch(() => {})}
            aria-pressed={favorite}
            aria-label="Favorite"
            sx={{
              border: 1,
              borderColor: "divider",
              borderRadius: 1,
              color: favorite ? "error.main" : "text.secondary",
            }}
          >
            <motion.span
              key={String(favorite)}
              initial={{ scale: 0.6 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 15 }}
              style={{ display: "flex" }}
            >
              {favorite ? <FavoriteIcon /> : <FavoriteBorderOutlinedIcon />}
            </motion.span>
          </IconButton>
        </Tooltip>
      </Stack>

      <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
        <CompareToggle product={product} variant="button" />
        {product.category?.builderSlot && (
          <Button component={Link} href="/builder" size="small" startIcon={<BuildOutlinedIcon />}>
            Use in PC Builder
          </Button>
        )}
      </Stack>
    </Box>
  );
}

function StockLine({ stock }) {
  if (stock === 0) return <MonoLabel color="error.main">Out of stock</MonoLabel>;
  if (stock <= LOW_STOCK) return <MonoLabel color="warning.main">Only {stock} left</MonoLabel>;
  return <MonoLabel color="success.main">In stock</MonoLabel>;
}

// − 1 + : stays between 1 and the stock
function QuantityStepper({ value, max, onChange, disabled }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
      }}
    >
      <IconButton
        size="small"
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= 1}
        aria-label="Less"
      >
        <RemoveIcon fontSize="small" />
      </IconButton>
      <Typography
        sx={{ fontFamily: FONTS.mono, minWidth: 28, textAlign: "center" }}
        aria-live="polite"
      >
        {value}
      </Typography>
      <IconButton
        size="small"
        onClick={() => onChange(value + 1)}
        disabled={disabled || value >= max}
        aria-label="More"
      >
        <AddIcon fontSize="small" />
      </IconButton>
    </Box>
  );
}
