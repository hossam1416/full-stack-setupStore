import Link from "next/link";
import { Alert, Box, Button, Typography } from "@mui/material";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import MonoLabel from "@/components/MonoLabel";
import { FREE_DELIVERY_FROM, deliveryFeeFor, formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { HAIRLINE } from "@/theme/patterns";

// The order on the right of the checkout: each line, delivery, the total and "Place order".
// `total` is the items only. The button submits the delivery form (form="checkout-form").
export default function OrderReview({ items, total, placing, error }) {
  const delivery = deliveryFeeFor(total);
  const freeDelivery = delivery === 0;

  return (
    <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.paper" }}>
      <Box sx={{ p: 3, pb: 2, display: "flex", justifyContent: "space-between" }}>
        <MonoLabel color="primary.main">/ Your order</MonoLabel>
        <Box
          component={Link}
          href="/cart"
          sx={{ fontSize: 14, color: "primary.main", textDecoration: "none" }}
        >
          Edit cart
        </Box>
      </Box>

      <Box sx={{ px: 3, maxHeight: 280, overflowY: "auto" }}>
        {items.map(({ product, quantity }) => (
          <Box
            key={product._id}
            sx={{
              display: "grid",
              gridTemplateColumns: "1fr auto",
              gap: 2,
              py: 1.25,
              "& + &": { borderTop: HAIRLINE },
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" fontWeight={600} noWrap title={product.name}>
                {product.name}
              </Typography>
              <MonoLabel sx={{ textTransform: "none" }}>
                {quantity} × {formatPrice(product.price)}
              </MonoLabel>
            </Box>
            <Typography variant="body2" sx={{ fontFamily: FONTS.mono }}>
              {formatPrice(product.price * quantity)}
            </Typography>
          </Box>
        ))}
      </Box>

      <Box sx={{ p: 3, borderTop: HAIRLINE }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
          <LocalShippingOutlinedIcon
            fontSize="small"
            sx={{ color: freeDelivery ? "success.main" : "text.secondary" }}
          />
          <Typography variant="body2" color={freeDelivery ? "success.main" : "text.secondary"}>
            {freeDelivery
              ? "Free delivery on this order"
              : `Free delivery on orders over ${formatPrice(FREE_DELIVERY_FROM)}`}
          </Typography>
        </Box>

        <Box sx={{ display: "flex", justifyContent: "space-between" }}>
          <Typography variant="body2" color="text.secondary">
            Items
          </Typography>
          <Typography variant="body2" sx={{ fontFamily: FONTS.mono }}>
            {formatPrice(total)}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", justifyContent: "space-between", mt: 0.5, mb: 2 }}>
          <Typography variant="body2" color="text.secondary">
            Delivery
          </Typography>
          <Typography variant="body2" sx={{ fontFamily: FONTS.mono }}>
            {freeDelivery ? "Free" : formatPrice(delivery)}
          </Typography>
        </Box>

        <Box
          sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", mb: 3 }}
        >
          <Typography fontWeight={700}>Total</Typography>
          <Typography sx={{ fontFamily: FONTS.mono, fontSize: 24, fontWeight: 500 }}>
            {formatPrice(total + delivery)}
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Button
          type="submit"
          form="checkout-form"
          variant="contained"
          size="large"
          fullWidth
          loading={placing}
        >
          Place order · {formatPrice(total + delivery)}
        </Button>
        <MonoLabel sx={{ display: "block", textAlign: "center", mt: 1.5, textTransform: "none" }}>
          You pay in cash when it arrives.
        </MonoLabel>
      </Box>
    </Box>
  );
}
