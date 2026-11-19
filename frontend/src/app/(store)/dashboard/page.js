"use client";

import { Container, Stack } from "@mui/material";
import { useApi } from "@/hooks/useApi";
import { cartService } from "@/services/cartService";
import { orderService } from "@/services/orderService";
import { favoriteService } from "@/services/favoriteService";
import { buildService } from "@/services/buildService";
import FadeIn from "@/components/FadeIn";
import Welcome from "./_components/Welcome";
import ShopBySection from "./_components/ShopBySection";
import NewArrivals from "./_components/NewArrivals";
import TopSellers from "./_components/TopSellers";

// The user's own numbers and latest order, shown by Welcome.
// A request that fails just counts as empty, so one error doesn't break the page.
async function loadOverview() {
  const safe = (request, fallback) => request.catch(() => fallback);

  const [cart, orders, favorites, builds] = await Promise.all([
    safe(cartService.get(), { items: [] }),
    safe(orderService.list(), []),
    safe(favoriteService.list(), []),
    safe(buildService.list(), []),
  ]);

  return {
    cartItems: cart.items.reduce((sum, item) => sum + item.quantity, 0),
    activeOrders: orders.filter((o) => o.status === "pending" || o.status === "shipped").length,
    favorites: favorites.length,
    lastOrder: orders[0] ?? null, // the API returns newest first
    savedBuilds: builds.length,
  };
}

// Home of the store after login. The sections appear one after another (0.1 s apart).
export default function DashboardPage() {
  const { data: overview } = useApi(loadOverview);

  const sections = [
    <Welcome key="welcome" overview={overview} />,
    <ShopBySection key="shop" />,
    <NewArrivals key="new" />,
    <TopSellers key="top" />,
  ];

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <Stack spacing={{ xs: 5, md: 7 }}>
        {sections.map((section, i) => (
          <FadeIn key={section.key} delay={i * 0.1}>
            {section}
          </FadeIn>
        ))}
      </Stack>
    </Container>
  );
}
