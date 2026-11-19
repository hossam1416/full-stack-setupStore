"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Alert, Box, Button, Container, Skeleton, Stack, Typography } from "@mui/material";
import { useApi } from "@/hooks/useApi";
import { orderService } from "@/services/orderService";
import MonoLabel from "@/components/MonoLabel";
import FadeIn from "@/components/FadeIn";
import OrderProgress from "@/components/OrderProgress";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { HAIRLINE } from "@/theme/patterns";

// Shown right after checkout: /order-confirmation?orderId=...
// useSearchParams needs a Suspense boundary in Next.js.
export default function OrderConfirmationPage() {
  return (
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 8 } }}>
      <Suspense fallback={null}>
        <Confirmation />
      </Suspense>
    </Container>
  );
}

function Confirmation() {
  const orderId = useSearchParams().get("orderId");
  const {
    data: order,
    loading,
    error,
  } = useApi(
    () => (orderId ? orderService.get(orderId) : Promise.reject(new Error("No order given"))),
    [orderId],
  );

  if (error) {
    return (
      <Alert
        severity="error"
        action={
          <Button component={Link} href="/account/orders" color="inherit" size="small">
            My orders
          </Button>
        }
      >
        We couldn&apos;t find this order.
      </Alert>
    );
  }

  if (loading) return <Skeleton variant="rounded" height={420} />;

  return (
    <Box>
      <Box sx={{ textAlign: "center", mb: 5 }}>
        <DrawnCheck />
        <FadeIn delay={0.4}>
          <MonoLabel color="primary.main">/ Order placed</MonoLabel>
          <Typography variant="h2" sx={{ fontSize: { xs: 30, md: 40 }, mt: 0.5, mb: 1 }}>
            Thank you for your order
          </Typography>
          <Typography color="text.secondary">
            Order <b>#{order._id.slice(-6).toUpperCase()}</b> is confirmed. You&apos;ll pay in cash
            when it arrives.
          </Typography>
        </FadeIn>
      </Box>

      <FadeIn delay={0.6}>
        <Box
          sx={{ border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.paper" }}
        >
          <Box sx={{ p: 3, display: "flex", justifyContent: "center", borderBottom: HAIRLINE }}>
            <OrderProgress status={order.status} />
          </Box>

          <Box sx={{ p: 3 }}>
            <MonoLabel color="primary.main">/ Items</MonoLabel>
            {order.items.map((item, i) => (
              <Box
                key={i}
                sx={{
                  display: "grid",
                  gridTemplateColumns: "1fr auto",
                  gap: 2,
                  py: 1.25,
                  "& + &": { borderTop: HAIRLINE },
                }}
              >
                <Box>
                  <Typography variant="body2" fontWeight={600}>
                    {item.nameAtPurchase}
                  </Typography>
                  <MonoLabel sx={{ textTransform: "none" }}>
                    {item.quantity} × {formatPrice(item.priceAtPurchase)}
                  </MonoLabel>
                </Box>
                <Typography variant="body2" sx={{ fontFamily: FONTS.mono }}>
                  {formatPrice(item.priceAtPurchase * item.quantity)}
                </Typography>
              </Box>
            ))}
            <Box
              sx={{ display: "flex", justifyContent: "space-between", py: 1, borderTop: HAIRLINE }}
            >
              <Typography variant="body2" color="text.secondary">
                Delivery
              </Typography>
              <Typography variant="body2" sx={{ fontFamily: FONTS.mono }}>
                {order.deliveryFee ? formatPrice(order.deliveryFee) : "Free"}
              </Typography>
            </Box>
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                borderTop: HAIRLINE,
                pt: 2,
              }}
            >
              <Typography fontWeight={700}>Total</Typography>
              <Typography sx={{ fontFamily: FONTS.mono, fontSize: 20 }}>
                {formatPrice(order.totalPrice)}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ p: 3, borderTop: HAIRLINE }}>
            <MonoLabel color="primary.main">/ Delivery to</MonoLabel>
            <Typography sx={{ mt: 1 }}>{order.shippingAddress}</Typography>
          </Box>
        </Box>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          justifyContent="center"
          sx={{ mt: 4 }}
        >
          <Button component={Link} href="/account/orders" variant="contained">
            View my orders
          </Button>
          <Button component={Link} href="/products" variant="outlined">
            Continue shopping
          </Button>
        </Stack>
      </FadeIn>
    </Box>
  );
}

// A green circle that draws itself, then the check mark inside it.
function DrawnCheck() {
  const reduceMotion = useReducedMotion();
  const draw = (delay) =>
    reduceMotion
      ? {}
      : {
          initial: { pathLength: 0 },
          animate: { pathLength: 1 },
          transition: { duration: 0.5, delay, ease: "easeOut" },
        };

  return (
    <Box sx={{ width: 72, height: 72, mx: "auto", mb: 3, color: "success.main" }}>
      <svg viewBox="0 0 52 52" width="72" height="72" fill="none" aria-hidden>
        <motion.circle
          cx="26"
          cy="26"
          r="24"
          stroke="currentColor"
          strokeWidth="2.5"
          {...draw(0)}
        />
        <motion.path
          d="M15 27 l7 7 l15 -15"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          {...draw(0.35)}
        />
      </svg>
    </Box>
  );
}
