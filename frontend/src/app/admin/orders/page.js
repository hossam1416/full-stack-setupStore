"use client";

import { useState } from "react";
import { Alert, Box, ButtonBase, Pagination, Skeleton, Typography } from "@mui/material";
import { useApi } from "@/hooks/useApi";
import { orderService } from "@/services/orderService";
import MonoLabel from "@/components/MonoLabel";
import { tint } from "@/theme/patterns";
import OrderRow from "./_components/OrderRow";

const FILTERS = ["all", "pending", "shipped", "delivered", "cancelled"];
const PER_PAGE = 20;

// /admin/orders: every order, newest first, filtered by status, 20 per page.
export default function AdminOrdersPage() {
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const { data, loading, error } = useApi(
    () =>
      orderService.adminList({
        status: status === "all" ? undefined : status,
        page,
        limit: PER_PAGE,
      }),
    [status, page],
  );

  function chooseFilter(next) {
    setStatus(next);
    setPage(1);
  }

  return (
    <Box sx={{ display: "grid", gap: 3 }}>
      <Box>
        <MonoLabel color="primary.main">/ Orders</MonoLabel>
        <Typography variant="h2" sx={{ fontSize: { xs: 28, md: 36 }, mt: 0.5 }}>
          Orders
        </Typography>
        {data && <MonoLabel>{data.total} orders</MonoLabel>}
      </Box>

      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {FILTERS.map((f) => (
          <FilterButton key={f} label={f} selected={f === status} onClick={() => chooseFilter(f)} />
        ))}
      </Box>

      {error ? (
        <Alert severity="error">{error.message}</Alert>
      ) : !data ? (
        <Skeleton variant="rounded" height={400} />
      ) : data.orders.length === 0 ? (
        <Typography color="text.secondary">No orders here.</Typography>
      ) : (
        <Box
          sx={{
            border: 1,
            borderColor: "divider",
            borderRadius: 1,
            bgcolor: "background.paper",
            // fade the old page while the next one loads
            opacity: loading ? 0.5 : 1,
            transition: "opacity 0.2s",
          }}
        >
          {data.orders.map((order) => (
            <OrderRow key={order._id} order={order} />
          ))}
        </Box>
      )}

      {data?.totalPages > 1 && (
        <Pagination
          count={data.totalPages}
          page={page}
          onChange={(_, value) => setPage(value)}
          shape="rounded"
          sx={{ justifySelf: "center" }}
        />
      )}
    </Box>
  );
}

function FilterButton({ label, selected, onClick }) {
  return (
    <ButtonBase
      onClick={onClick}
      aria-pressed={selected}
      sx={{
        px: 1.5,
        py: 0.75,
        border: 1,
        borderRadius: 1,
        borderColor: selected ? "primary.main" : "divider",
        bgcolor: selected ? tint() : "background.paper",
        color: selected ? "primary.main" : "text.primary",
        fontSize: 14,
        fontWeight: 600,
        textTransform: "capitalize",
        "&:hover": { borderColor: "primary.main" },
      }}
    >
      {label}
    </ButtonBase>
  );
}
