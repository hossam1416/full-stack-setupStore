"use client";

import { useState } from "react";
import Link from "next/link";
import { Alert, Box, Button, ButtonBase, Skeleton, Typography } from "@mui/material";
import { useApi } from "@/hooks/useApi";
import { orderService } from "@/services/orderService";
import MonoLabel from "@/components/MonoLabel";
import FadeIn from "@/components/FadeIn";
import { tint } from "@/theme/patterns";
import OrderCard from "./_components/OrderCard";

// Status filters. "Active" = not finished yet (pending or on the way).
const FILTERS = [
  { key: "all", label: "All", match: () => true },
  { key: "active", label: "Active", match: (o) => ["pending", "shipped"].includes(o.status) },
  { key: "delivered", label: "Delivered", match: (o) => o.status === "delivered" },
  { key: "cancelled", label: "Cancelled", match: (o) => o.status === "cancelled" },
];

// /account/orders: every order of the user, newest first, with a filter per status.
export default function OrdersPage() {
  const { data: orders, loading, error } = useApi(() => orderService.list());
  const [filter, setFilter] = useState("all");

  if (error) return <Alert severity="error">We couldn&apos;t load your orders. Try again.</Alert>;

  if (loading) {
    return (
      <Box sx={{ display: "grid", gap: 2 }}>
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} variant="rounded" height={130} />
        ))}
      </Box>
    );
  }

  if (orders.length === 0) return <EmptyState />;

  // Hide filters with nothing in them ("Cancelled 0" is just noise)
  const options = FILTERS.map((f) => ({ ...f, count: orders.filter(f.match).length })).filter(
    (f) => f.key === "all" || f.count > 0,
  );
  const active = FILTERS.find((f) => f.key === filter) ?? FILTERS[0];
  const shown = orders.filter(active.match);

  return (
    <Box>
      {options.length > 2 && (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 3 }}>
          {options.map((option) => {
            const selected = option.key === active.key;
            return (
              <ButtonBase
                key={option.key}
                onClick={() => setFilter(option.key)}
                aria-pressed={selected}
                sx={{
                  gap: 1,
                  px: 1.5,
                  py: 0.75,
                  border: 1,
                  borderRadius: 1,
                  borderColor: selected ? "primary.main" : "divider",
                  bgcolor: selected ? tint() : "background.paper",
                  color: selected ? "primary.main" : "text.primary",
                  fontSize: 14,
                  fontWeight: 600,
                  transition: "border-color 0.2s, background-color 0.2s",
                  "&:hover": { borderColor: "primary.main" },
                }}
              >
                {option.label}
                <MonoLabel color="inherit" sx={{ fontSize: 11 }}>
                  {option.count}
                </MonoLabel>
              </ButtonBase>
            );
          })}
        </Box>
      )}

      <Box sx={{ display: "grid", gap: 2 }}>
        {shown.map((order, i) => (
          <FadeIn key={order._id} delay={Math.min(i, 5) * 0.05}>
            {/* the newest order starts open, so its details are one look away */}
            <OrderCard order={order} defaultOpen={i === 0 && active.key === "all"} />
          </FadeIn>
        ))}
      </Box>
    </Box>
  );
}

function EmptyState() {
  return (
    <Box
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        bgcolor: "background.paper",
        p: { xs: 3, md: 5 },
      }}
    >
      <MonoLabel color="primary.main">/ No orders yet</MonoLabel>
      <Typography variant="h5" sx={{ mt: 1, mb: 1 }}>
        You haven&apos;t ordered anything yet
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3, maxWidth: 480 }}>
        Your orders will show up here with their status, from pending to delivered.
      </Typography>
      <Button component={Link} href="/products" variant="contained">
        Browse products
      </Button>
    </Box>
  );
}
