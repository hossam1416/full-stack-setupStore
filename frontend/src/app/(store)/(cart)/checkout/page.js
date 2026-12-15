"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, Box, Button, Container, Skeleton, Typography } from "@mui/material";
import { useApi } from "@/hooks/useApi";
import { cartService } from "@/services/cartService";
import { orderService } from "@/services/orderService";
import { useAuth } from "@/context/AuthContext";
import { useShop } from "@/context/ShopContext";
import MonoLabel from "@/components/MonoLabel";
import FadeIn from "@/components/FadeIn";
import DeliveryForm, {
  EMPTY_DETAILS,
  toShippingAddress,
  validateDetails,
} from "./_components/DeliveryForm";
import OrderReview from "./_components/OrderReview";

// saved in the browser for the next order
const SAVED_KEY = "deliveryDetails";

export default function CheckoutPage() {
  const { data: cart, loading, error } = useApi(() => cartService.get());

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <MonoLabel color="primary.main">/ Checkout</MonoLabel>
      <Typography variant="h2" sx={{ fontSize: { xs: 30, md: 40 }, mt: 0.5, mb: 4 }}>
        Checkout
      </Typography>

      {error ? (
        <Alert severity="error">
          We couldn&apos;t load your cart. Refresh the page to try again.
        </Alert>
      ) : loading ? (
        <Skeleton variant="rounded" height={420} />
      ) : cart.items.length === 0 ? (
        <EmptyCart />
      ) : (
        <Checkout items={cart.items} />
      )}
    </Container>
  );
}

function Checkout({ items }) {
  const router = useRouter();
  const { user } = useAuth();
  const { clearCartCount } = useShop();
  const [details, setDetails] = useState(() => loadDetails(user));
  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");

  const total = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);

  async function placeOrder(e) {
    e.preventDefault();
    const found = validateDetails(details);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setPlacing(true);
    setError("");
    try {
      const order = await orderService.create(toShippingAddress(details));
      saveDetails(details);
      clearCartCount();
      router.replace(`/order-confirmation?orderId=${order._id}`);
    } catch (err) {
      setError(err.message);
      setPlacing(false);
    }
  }

  return (
    <FadeIn>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { md: "1fr 380px" },
          gap: { xs: 4, md: 6 },
          alignItems: "start",
        }}
      >
        <Box component="form" id="checkout-form" onSubmit={placeOrder} noValidate>
          <DeliveryForm details={details} errors={errors} onChange={setDetails} />
        </Box>
        <Box sx={{ position: { md: "sticky" }, top: { md: 88 } }}>
          <OrderReview items={items} total={total} placing={placing} error={error} />
        </Box>
      </Box>
    </FadeIn>
  );
}

function loadDetails(user) {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVED_KEY));
    if (saved) return { ...EMPTY_DETAILS, ...saved, notes: "" };
  } catch {
    // localStorage can be blocked
  }
  return { ...EMPTY_DETAILS, fullName: user?.username ?? "" };
}

function saveDetails({ notes, ...details }) {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(details)); // notes are for this order only
  } catch {
    // localStorage can be blocked
  }
}

function EmptyCart() {
  return (
    <Box
      sx={{
        py: 8,
        textAlign: "center",
        border: 1,
        borderStyle: "dashed",
        borderColor: "divider",
        borderRadius: 1,
      }}
    >
      <Typography variant="h5" sx={{ mb: 1 }}>
        Your cart is empty
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Add something to your cart before checking out.
      </Typography>
      <Button component={Link} href="/products" variant="contained">
        Browse the shop
      </Button>
    </Box>
  );
}
