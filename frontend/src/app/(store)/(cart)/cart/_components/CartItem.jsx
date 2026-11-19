"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Box, IconButton, Tooltip, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import CloseIcon from "@mui/icons-material/Close";
import FavoriteBorderOutlinedIcon from "@mui/icons-material/FavoriteBorderOutlined";
import MonoLabel from "@/components/MonoLabel";
import { ImagePlaceholder } from "@/components/CategoryIcon";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";

const LOW_STOCK = 5;

// One cart line: photo, name, unit price, stock note, − qty +, line total, save / remove.
export default function CartItem({ item, error, onQuantity, onRemove, onSave }) {
  const { product, quantity } = item;
  const image = product.images?.[0];
  const unavailable = product.stock === 0;
  const tooMany = !unavailable && quantity > product.stock;

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "72px 1fr", sm: "88px 1fr auto auto" },
        gridTemplateAreas: {
          xs: `"photo info" "qty total"`,
          sm: `"photo info qty total"`,
        },
        alignItems: "center",
        columnGap: { xs: 2, sm: 3 },
        rowGap: 2,
        p: 2,
        opacity: unavailable ? 0.7 : 1,
      }}
    >
      <Box
        component={Link}
        href={`/products/${product.slug}`}
        sx={{
          gridArea: "photo",
          aspectRatio: "1",
          border: 1,
          borderColor: "divider",
          borderRadius: 1,
          overflow: "hidden",
          display: "block",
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
          <ImagePlaceholder category={product.category} iconSize={28} />
        )}
      </Box>

      <Box sx={{ gridArea: "info", minWidth: 0 }}>
        <MonoLabel>{product.category?.name}</MonoLabel>
        <Typography
          component={Link}
          href={`/products/${product.slug}`}
          fontWeight={600}
          sx={{
            display: "block",
            color: "text.primary",
            textDecoration: "none",
            "&:hover": { color: "primary.main" },
          }}
        >
          {product.name}
        </Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, mt: 0.5, alignItems: "center" }}>
          <MonoLabel sx={{ textTransform: "none" }}>{formatPrice(product.price)} each</MonoLabel>
          <StockNote product={product} tooMany={tooMany} />
        </Box>
        {error && (
          <MonoLabel color="error.main" sx={{ display: "block", mt: 0.5, textTransform: "none" }}>
            {error}
          </MonoLabel>
        )}
        <Box sx={{ display: "flex", gap: 0.5, mt: 1, ml: -1 }}>
          <Tooltip title="Save for later (moves it to favorites)">
            <IconButton size="small" onClick={onSave} aria-label="Save for later">
              <FavoriteBorderOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Remove">
            <IconButton size="small" onClick={onRemove} aria-label={`Remove ${product.name}`}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      <Box sx={{ gridArea: "qty" }}>
        <QuantityStepper
          value={quantity}
          max={product.stock}
          disabled={unavailable}
          onChange={onQuantity}
        />
      </Box>

      <Typography
        sx={{
          gridArea: "total",
          fontFamily: FONTS.mono,
          fontWeight: 500,
          textAlign: "right",
          minWidth: 110,
        }}
      >
        {formatPrice(product.price * quantity)}
      </Typography>
    </Box>
  );
}

function StockNote({ product, tooMany }) {
  if (product.stock === 0) {
    return <MonoLabel color="error.main">No longer in stock</MonoLabel>;
  }
  if (tooMany) {
    return <MonoLabel color="error.main">Only {product.stock} available</MonoLabel>;
  }
  if (product.stock <= LOW_STOCK) {
    return <MonoLabel color="warning.main">Only {product.stock} left</MonoLabel>;
  }
  return null;
}

// − 2 + : the new number slides in from below.
function QuantityStepper({ value, max, disabled, onChange }) {
  return (
    <Box
      sx={{
        display: "inline-flex",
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
      <Box sx={{ position: "relative", width: 32, height: 24, overflow: "hidden" }}>
        <AnimatePresence initial={false}>
          <motion.span
            key={value}
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -12, opacity: 0 }}
            transition={{ duration: 0.15 }}
            style={{
              position: "absolute",
              inset: 0,
              display: "grid",
              placeItems: "center",
              fontFamily: "var(--font-mono)",
            }}
            aria-live="polite"
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </Box>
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
