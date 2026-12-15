"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Box,
  Card,
  CardActionArea,
  CardMedia,
  CircularProgress,
  IconButton,
  Tooltip,
  Typography,
} from "@mui/material";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderOutlinedIcon from "@mui/icons-material/FavoriteBorderOutlined";
import AddShoppingCartOutlinedIcon from "@mui/icons-material/AddShoppingCartOutlined";
import CheckIcon from "@mui/icons-material/Check";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlined";
import { useShop } from "@/context/ShopContext";
import MonoLabel from "@/components/MonoLabel";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { ImagePlaceholder } from "@/components/CategoryIcon";
import CompareToggle from "@/components/CompareToggle";
import { productPhoto } from "@/theme/patterns";

// the buttons are shown only inside the store
export default function ProductCard({ product, href = `/products/${product.slug}` }) {
  const shop = useShop();
  const inStock = product.stock > 0;
  const image = product.images?.[0];

  return (
    <Card
      sx={{
        position: "relative",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        "&:hover": { borderColor: "primary.main" },
      }}
    >
      <CardActionArea component={Link} href={href} sx={{ flex: 1 }}>
        <Box
          sx={{
            aspectRatio: "16 / 10",
            bgcolor: "background.default",
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          {image ? (
            <CardMedia component="img" image={image} alt={product.name} sx={productPhoto(1.5)} />
          ) : (
            <ImagePlaceholder category={product.category} />
          )}
        </Box>

        <Box sx={{ px: 2, pt: 2 }}>
          <MonoLabel>
            {[product.brand, product.category?.name].filter(Boolean).join(" / ")}
          </MonoLabel>
          <Typography fontWeight={600} sx={{ mt: 0.5 }} noWrap title={product.name}>
            {product.name}
          </Typography>
        </Box>
      </CardActionArea>

      {/* a button can't be inside a link */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, px: 2, pb: 1.5, pt: 1 }}>
        <Typography sx={{ fontFamily: FONTS.mono, fontWeight: 500 }}>
          {formatPrice(product.price)}
        </Typography>
        <MonoLabel color={inStock ? "success.main" : "error.main"} sx={{ ml: "auto" }}>
          {inStock ? "In stock" : "Out of stock"}
        </MonoLabel>
        {shop && <AddToCartButton productId={product._id} disabled={!inStock} />}
      </Box>

      {shop && <FavoriteButton productId={product._id} />}
      <CompareToggle product={product} sx={{ position: "absolute", top: 8, left: 8 }} />
    </Card>
  );
}

function FavoriteButton({ productId }) {
  const { isFavorite, toggleFavorite } = useShop();
  const active = isFavorite(productId);

  return (
    <Tooltip title={active ? "Remove from favorites" : "Add to favorites"}>
      <IconButton
        onClick={() => toggleFavorite(productId).catch(() => {})}
        aria-label={active ? "Remove from favorites" : "Add to favorites"}
        aria-pressed={active}
        size="small"
        sx={{
          position: "absolute",
          top: 8,
          right: 8,
          bgcolor: "background.paper",
          border: 1,
          borderColor: "divider",
          color: active ? "error.main" : "text.secondary",
          "&:hover": { bgcolor: "background.paper", color: "error.main" },
        }}
      >
        <motion.span
          key={String(active)}
          initial={{ scale: 0.6 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 500, damping: 15 }}
          style={{ display: "flex" }}
        >
          {active ? (
            <FavoriteIcon fontSize="small" />
          ) : (
            <FavoriteBorderOutlinedIcon fontSize="small" />
          )}
        </motion.span>
      </IconButton>
    </Tooltip>
  );
}

function AddToCartButton({ productId, disabled }) {
  const { addToCart } = useShop();
  const [state, setState] = useState({ status: "idle", message: "" });

  async function add() {
    setState({ status: "adding", message: "" });
    try {
      await addToCart(productId);
      setState({ status: "added", message: "" });
    } catch (error) {
      setState({ status: "error", message: error.message });
    }
    setTimeout(() => setState({ status: "idle", message: "" }), 1800);
  }

  const icons = {
    idle: <AddShoppingCartOutlinedIcon fontSize="small" />,
    adding: <CircularProgress size={16} />,
    added: <CheckIcon fontSize="small" />,
    error: <ErrorOutlineIcon fontSize="small" />,
  };

  return (
    <Tooltip title={state.message || (disabled ? "Out of stock" : "Add to cart")}>
      <span>
        <IconButton
          onClick={add}
          disabled={disabled || state.status === "adding"}
          aria-label="Add to cart"
          size="small"
          color={
            state.status === "error" ? "error" : state.status === "added" ? "success" : "primary"
          }
          sx={{ border: 1, borderColor: "divider" }}
        >
          {icons[state.status]}
        </IconButton>
      </span>
    </Tooltip>
  );
}
