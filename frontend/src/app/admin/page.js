"use client";

import Link from "next/link";
import { Alert, Box, Button, Skeleton, Typography } from "@mui/material";
import { useApi } from "@/hooks/useApi";
import { orderService } from "@/services/orderService";
import MonoLabel from "@/components/MonoLabel";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { HAIRLINE } from "@/theme/patterns";

const STATUS_COLORS = {
  pending: "warning.main",
  shipped: "info.main",
  delivered: "success.main",
  cancelled: "error.main",
};

// /admin: the store's numbers, all from GET /orders/admin/stats.
export default function AdminDashboard() {
  const { data: stats, loading, error } = useApi(() => orderService.adminStats());

  if (error) return <Alert severity="error">{error.message}</Alert>;
  if (loading) return <Skeleton variant="rounded" height={480} />;

  return (
    <Box sx={{ display: "grid", gap: 3 }}>
      <Box>
        <MonoLabel color="primary.main">/ Dashboard</MonoLabel>
        <Typography variant="h2" sx={{ fontSize: { xs: 28, md: 36 }, mt: 0.5 }}>
          Store overview
        </Typography>
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr 1fr", lg: "repeat(4, 1fr)" },
          gap: 2,
        }}
      >
        <Stat label="Revenue" value={formatPrice(stats.revenue)} note="cancelled orders excluded" />
        <Stat label="Average order" value={formatPrice(stats.averageOrderValue)} />
        <Stat label="Products" value={stats.productsCount} />
        <Stat label="Customers" value={stats.customersCount} />
      </Box>

      <Panel title="Orders by status">
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(4, 1fr)" } }}>
          {Object.entries(stats.ordersByStatus).map(([status, count]) => (
            <Box key={status} sx={{ p: 2 }}>
              <MonoLabel color={STATUS_COLORS[status]}>{status}</MonoLabel>
              <Typography sx={{ fontFamily: FONTS.mono, fontSize: 26 }}>{count}</Typography>
            </Box>
          ))}
        </Box>
      </Panel>

      <Box sx={{ display: "grid", gridTemplateColumns: { lg: "3fr 2fr" }, gap: 3 }}>
        <Panel title="Recent orders" link={{ href: "/admin/orders", label: "All orders" }}>
          <RecentOrders orders={stats.recentOrders} />
        </Panel>
        <Panel title="Low stock" link={{ href: "/admin/products", label: "Products" }}>
          <LowStock products={stats.lowStock} />
        </Panel>
      </Box>
    </Box>
  );
}

// One number in a box: label on top, value under it.
function Stat({ label, value, note }) {
  return (
    <Box
      sx={{
        p: 2.5,
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        bgcolor: "background.paper",
      }}
    >
      <MonoLabel>{label}</MonoLabel>
      <Typography sx={{ fontFamily: FONTS.mono, fontSize: { xs: 20, md: 26 }, mt: 0.5 }}>
        {value}
      </Typography>
      {note && (
        <MonoLabel sx={{ textTransform: "none", fontSize: 11 }} color="text.disabled">
          {note}
        </MonoLabel>
      )}
    </Box>
  );
}

// A bordered box with a title bar and an optional link on the right.
function Panel({ title, link, children }) {
  return (
    <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.paper" }}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          px: 2,
          py: 1.5,
          borderBottom: HAIRLINE,
        }}
      >
        <MonoLabel color="primary.main">/ {title}</MonoLabel>
        {link && (
          <Button component={Link} href={link.href} size="small">
            {link.label}
          </Button>
        )}
      </Box>
      {children}
    </Box>
  );
}

// The 5 newest orders: number, customer, date, total, status.
function RecentOrders({ orders }) {
  if (orders.length === 0) return <Empty text="No orders yet." />;

  return orders.map((order) => (
    <Row key={order._id}>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontFamily: FONTS.mono, fontWeight: 600 }}>
          #{order._id.slice(-6).toUpperCase()}
        </Typography>
        <Typography variant="body2" color="text.secondary" noWrap>
          {order.user?.username ?? "Deleted user"} ·{" "}
          {new Date(order.createdAt).toLocaleDateString("en-GB")}
        </Typography>
      </Box>
      <Box sx={{ textAlign: "right" }}>
        <Typography sx={{ fontFamily: FONTS.mono }}>{formatPrice(order.totalPrice)}</Typography>
        <MonoLabel color={STATUS_COLORS[order.status]} sx={{ fontSize: 11 }}>
          {order.status}
        </MonoLabel>
      </Box>
    </Row>
  ));
}

// Products with less than 10 in stock, lowest first.
function LowStock({ products }) {
  if (products.length === 0) return <Empty text="Every product has 10 or more in stock." />;

  return products.map((product) => (
    <Row key={product._id}>
      <Typography
        component={Link}
        href={`/products/${product.slug}`}
        variant="body2"
        fontWeight={600}
        noWrap
        sx={{ color: "text.primary", textDecoration: "none", "&:hover": { color: "primary.main" } }}
      >
        {product.name}
      </Typography>
      <MonoLabel color={product.stock === 0 ? "error.main" : "warning.main"}>
        {product.stock === 0 ? "out" : `${product.stock} left`}
      </MonoLabel>
    </Row>
  ));
}

function Row({ children }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 2,
        px: 2,
        py: 1.5,
        "& + &": { borderTop: HAIRLINE },
      }}
    >
      {children}
    </Box>
  );
}

function Empty({ text }) {
  return (
    <Typography color="text.secondary" sx={{ p: 2 }}>
      {text}
    </Typography>
  );
}
