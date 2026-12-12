"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Alert,
  Box,
  Button,
  Container,
  Dialog,
  DialogActions,
  DialogTitle,
  Skeleton,
  Snackbar,
  Typography,
} from "@mui/material";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import { useApi } from "@/hooks/useApi";
import { cartService } from "@/services/cartService";
import { favoriteService } from "@/services/favoriteService";
import { useShop } from "@/context/ShopContext";
import MonoLabel from "@/components/MonoLabel";
import ProductCard from "@/components/ProductCard";
import FadeIn from "@/components/FadeIn";
import CartItem from "./_components/CartItem";
import CartSummary from "./_components/CartSummary";

export default function CartPage() {
  const { data: cart, loading, error } = useApi(() => cartService.get());

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      {/* a failed request is not an empty cart: say so instead */}
      {error ? (
        <Alert severity="error">
          We couldn&apos;t load your cart. Refresh the page to try again.
        </Alert>
      ) : loading ? (
        <Skeleton variant="rounded" height={360} />
      ) : (
        // Edits happen inside CartView, starting from the loaded cart
        <CartView initialItems={cart?.items ?? []} />
      )}
    </Container>
  );
}

// The cart lines and the summary. Every change updates the screen first and then the
// server (through ShopContext, so the header badge follows); a failed change is undone.
function CartView({ initialItems }) {
  const { setCartQuantity, removeFromCart, clearCart, addToCart, isFavorite, toggleFavorite } =
    useShop();
  const [items, setItems] = useState(initialItems);
  const [errors, setErrors] = useState({}); // productId -> message
  const [toast, setToast] = useState(null); // { message, undo }
  const [confirmClear, setConfirmClear] = useState(false);

  const setError = (id, message) => setErrors((all) => ({ ...all, [id]: message }));
  const replaceItems = (update) => setItems((list) => update(list));

  async function changeQuantity(item, quantity) {
    const id = item.product._id;
    const previous = item.quantity;
    replaceItems((list) => list.map((i) => (i.product._id === id ? { ...i, quantity } : i)));
    setError(id, null);
    try {
      await setCartQuantity(id, quantity);
    } catch (error) {
      replaceItems((list) =>
        list.map((i) => (i.product._id === id ? { ...i, quantity: previous } : i)),
      );
      setError(id, error.message);
    }
  }

  // Removes the line, then offers Undo (which puts it back at the same place).
  async function remove(item, message = `Removed ${item.product.name}`) {
    const id = item.product._id;
    const index = items.findIndex((i) => i.product._id === id);
    replaceItems((list) => list.filter((i) => i.product._id !== id));
    try {
      await removeFromCart(id);
      setToast({
        message,
        undo: async () => {
          await addToCart(id, item.quantity);
          replaceItems((list) => [...list.slice(0, index), item, ...list.slice(index)]);
        },
      });
    } catch (error) {
      replaceItems((list) => [...list.slice(0, index), item, ...list.slice(index)]);
      setError(id, error.message);
    }
  }

  async function saveForLater(item) {
    if (!isFavorite(item.product._id)) await toggleFavorite(item.product._id).catch(() => {});
    remove(item, `Moved ${item.product.name} to favorites`);
  }

  // One request empties the cart. If it fails, the items come back with a message.
  async function emptyCart() {
    setConfirmClear(false);
    const all = items;
    setItems([]);
    try {
      await clearCart();
    } catch (error) {
      setItems(all);
      setToast({ message: error.message });
    }
  }

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const total = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const problem = items.some((i) => i.product.stock === 0)
    ? "Remove the items that are no longer in stock to continue."
    : items.some((i) => i.quantity > i.product.stock)
      ? "Lower the quantities that are more than what's in stock."
      : null;

  return (
    <>
      <Box sx={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", mb: 3 }}>
        <Box>
          <MonoLabel color="primary.main">/ Cart</MonoLabel>
          <Typography variant="h2" sx={{ fontSize: { xs: 30, md: 40 }, mt: 0.5 }}>
            Your cart
          </Typography>
        </Box>
        {items.length > 0 && (
          <Button
            size="small"
            onClick={() => setConfirmClear(true)}
            sx={{ color: "text.secondary" }}
          >
            Clear cart
          </Button>
        )}
      </Box>

      {items.length === 0 ? (
        <EmptyCart />
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { md: "1fr 340px" },
            gap: { xs: 3, md: 4 },
            alignItems: "start",
          }}
        >
          <Box
            sx={{
              border: 1,
              borderColor: "divider",
              borderRadius: 1,
              bgcolor: "background.paper",
              overflow: "hidden",
            }}
          >
            {/* a removed line folds away; the ones under it move up */}
            <AnimatePresence initial={false}>
              {items.map((item, i) => (
                <motion.div
                  key={item.product._id}
                  layout
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  style={{
                    overflow: "hidden",
                    borderTop: i > 0 ? "1px solid var(--mui-palette-divider)" : "none",
                  }}
                >
                  <CartItem
                    item={item}
                    error={errors[item.product._id]}
                    onQuantity={(quantity) => changeQuantity(item, quantity)}
                    onRemove={() => remove(item)}
                    onSave={() => saveForLater(item)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </Box>

          <Box sx={{ position: { md: "sticky" }, top: { md: 88 } }}>
            <CartSummary itemCount={itemCount} total={total} problem={problem} />
          </Box>
        </Box>
      )}

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={5000}
        onClose={(_, reason) => reason !== "clickaway" && setToast(null)}
        message={toast?.message}
        // an error message has nothing to undo
        action={
          toast?.undo && (
            <Button
              color="primary"
              size="small"
              onClick={() => {
                toast.undo().catch(() => {});
                setToast(null);
              }}
            >
              Undo
            </Button>
          )
        }
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      />

      <Dialog open={confirmClear} onClose={() => setConfirmClear(false)}>
        <DialogTitle>Remove everything from your cart?</DialogTitle>
        <DialogActions>
          <Button onClick={() => setConfirmClear(false)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={emptyCart}>
            Clear cart
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

// Empty cart: a way back to the shop, and a few in-stock favorites to start from.
function EmptyCart() {
  const { data: favorites } = useApi(() => favoriteService.list());
  const suggestions = (favorites ?? []).filter((p) => p.stock > 0).slice(0, 3);

  return (
    <FadeIn>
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
        <ShoppingCartOutlinedIcon sx={{ fontSize: 48, color: "text.disabled", mb: 2 }} />
        <Typography variant="h5" sx={{ mb: 1 }}>
          Your cart is empty
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Find something you like in the shop.
        </Typography>
        <Button component={Link} href="/products" variant="contained">
          Browse the shop
        </Button>
      </Box>

      {suggestions.length > 0 && (
        <Box sx={{ mt: 6 }}>
          <MonoLabel color="primary.main">/ From your favorites</MonoLabel>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" },
              gap: 2,
              mt: 2,
            }}
          >
            {suggestions.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </Box>
        </Box>
      )}
    </FadeIn>
  );
}
