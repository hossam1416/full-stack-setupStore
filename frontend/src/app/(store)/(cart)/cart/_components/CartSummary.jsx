"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Alert, Box, Button, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import MonoLabel from "@/components/MonoLabel";
import AnimatedNumber from "@/components/AnimatedNumber";
import { FREE_DELIVERY_FROM, deliveryFeeFor, formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { HAIRLINE } from "@/theme/patterns";

// The box next to the cart: items, delivery, total, checkout button.
// `total` is the items only; the delivery fee is added here.
// `problem` (an out-of-stock item...) disables checkout and says why.
export default function CartSummary({ itemCount, total, problem }) {
  const delivery = deliveryFeeFor(total);

  return (
    <Box
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        bgcolor: "background.paper",
        p: 3,
      }}
    >
      <MonoLabel color="primary.main">/ Summary</MonoLabel>

      <Box sx={{ display: "flex", justifyContent: "space-between", mt: 2 }}>
        <Typography color="text.secondary">Items ({itemCount})</Typography>
        <Typography sx={{ fontFamily: FONTS.mono }}>{formatPrice(total)}</Typography>
      </Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", mt: 1 }}>
        <Typography color="text.secondary">Delivery</Typography>
        <Typography
          sx={{ fontFamily: FONTS.mono }}
          color={delivery ? "text.primary" : "success.main"}
        >
          {delivery ? formatPrice(delivery) : "Free"}
        </Typography>
      </Box>

      <FreeDelivery total={total} />

      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          borderTop: HAIRLINE,
          pt: 2,
          mt: 2,
          mb: 3,
        }}
      >
        <Typography fontWeight={700}>Total</Typography>
        <Typography sx={{ fontFamily: FONTS.mono, fontSize: 24, fontWeight: 500 }}>
          <AnimatedNumber value={total + delivery} format={formatPrice} />
        </Typography>
      </Box>

      {problem && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {problem}
        </Alert>
      )}

      <Button
        component={Link}
        href="/checkout"
        variant="contained"
        size="large"
        fullWidth
        endIcon={<ArrowForwardIcon />}
        disabled={Boolean(problem)}
      >
        Checkout
      </Button>
      <Button component={Link} href="/products" fullWidth sx={{ mt: 1 }}>
        Continue shopping
      </Button>
    </Box>
  );
}

// "Add JOD 23.00 more for free delivery" with a bar that fills up as the cart grows,
// or a green "Free delivery" once the total reaches FREE_DELIVERY_FROM.
function FreeDelivery({ total }) {
  const reached = total >= FREE_DELIVERY_FROM;
  const progress = Math.min(total / FREE_DELIVERY_FROM, 1);

  return (
    <Box sx={{ mt: 2 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
        <LocalShippingOutlinedIcon
          fontSize="small"
          sx={{ color: reached ? "success.main" : "text.secondary" }}
        />
        <Typography variant="body2" color={reached ? "success.main" : "text.secondary"}>
          {reached
            ? "Free delivery on this order"
            : `Add ${formatPrice(FREE_DELIVERY_FROM - total)} more for free delivery`}
        </Typography>
      </Box>
      <Box sx={{ height: 4, borderRadius: 2, bgcolor: "divider", overflow: "hidden" }}>
        <motion.div
          initial={false}
          animate={{ scaleX: progress }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          style={{
            height: "100%",
            transformOrigin: "left",
            background: reached
              ? "var(--mui-palette-success-main)"
              : "var(--mui-palette-primary-main)",
          }}
        />
      </Box>
      <MonoLabel sx={{ display: "block", mt: 0.75, textTransform: "none", fontSize: 11 }}>
        Free delivery on orders over {formatPrice(FREE_DELIVERY_FROM)}
      </MonoLabel>
    </Box>
  );
}
