"use client";

import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { orderService } from "@/services/orderService";
import MonoLabel from "@/components/MonoLabel";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { HAIRLINE } from "@/theme/patterns";

const STATUSES = ["pending", "shipped", "delivered", "cancelled"];

// One order in the admin list: summary + status menu, and a "Details" button
// that shows the items and the delivery address.
export default function OrderRow({ order }) {
  const [status, setStatus] = useState(order.status);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);

  async function changeStatus(next) {
    setSaving(true);
    setError("");
    try {
      const updated = await orderService.setStatus(order._id, next);
      setStatus(updated.status);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleSelect(e) {
    const next = e.target.value;
    // Cancelling can't be undone and puts the items back in stock: ask first
    if (next === "cancelled") setConfirmCancel(true);
    else changeStatus(next);
  }

  return (
    <Box sx={{ "& + &": { borderTop: HAIRLINE } }}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr auto", md: "110px 1fr 130px 140px 160px auto" },
          alignItems: "center",
          gap: 2,
          p: 2,
        }}
      >
        <Typography sx={{ fontFamily: FONTS.mono, fontWeight: 600 }}>
          #{order._id.slice(-6).toUpperCase()}
        </Typography>

        <Box sx={{ minWidth: 0, display: { xs: "none", md: "block" } }}>
          <Typography variant="body2" fontWeight={600} noWrap>
            {order.user?.username ?? "Deleted user"}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {order.user?.email}
          </Typography>
        </Box>

        <MonoLabel sx={{ display: { xs: "none", md: "block" } }}>
          {new Date(order.createdAt).toLocaleDateString("en-GB")} · {itemCount}{" "}
          {itemCount === 1 ? "item" : "items"}
        </MonoLabel>

        <Typography sx={{ fontFamily: FONTS.mono, textAlign: { md: "right" } }}>
          {formatPrice(order.totalPrice)}
        </Typography>

        <TextField
          select
          size="small"
          value={status}
          onChange={handleSelect}
          disabled={saving || status === "cancelled"}
          sx={{ gridColumn: { xs: "1", md: "auto" } }}
        >
          {STATUSES.map((s) => (
            // a delivered order can't be cancelled (the backend refuses it)
            <MenuItem key={s} value={s} disabled={s === "cancelled" && status === "delivered"}>
              {s}
            </MenuItem>
          ))}
        </TextField>

        <Button size="small" onClick={() => setOpen((o) => !o)}>
          {open ? "Hide" : "Details"}
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mx: 2, mb: 2 }}>
          {error}
        </Alert>
      )}

      <Collapse in={open}>
        <OrderDetails order={order} />
      </Collapse>

      <Dialog open={confirmCancel} onClose={() => setConfirmCancel(false)}>
        <DialogTitle>Cancel this order?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            The items go back into stock. A cancelled order can&apos;t be changed again.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmCancel(false)}>Keep it</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              setConfirmCancel(false);
              changeStatus("cancelled");
            }}
          >
            Cancel order
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

// Items (name, qty × price, line total) and the delivery address.
function OrderDetails({ order }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { md: "2fr 1fr" },
        gap: 3,
        px: 2,
        pb: 2,
      }}
    >
      <Box>
        <MonoLabel color="primary.main">/ Items</MonoLabel>
        {order.items.map((item, i) => (
          <Box key={i} sx={{ display: "flex", justifyContent: "space-between", gap: 2, py: 0.75 }}>
            <Typography variant="body2">
              {item.nameAtPurchase ?? "Product"}{" "}
              <MonoLabel sx={{ textTransform: "none" }}>
                {item.quantity} × {formatPrice(item.priceAtPurchase)}
              </MonoLabel>
            </Typography>
            <Typography variant="body2" sx={{ fontFamily: FONTS.mono }}>
              {formatPrice(item.priceAtPurchase * item.quantity)}
            </Typography>
          </Box>
        ))}
        <Box sx={{ display: "flex", justifyContent: "space-between", py: 1, borderTop: HAIRLINE }}>
          <Typography variant="body2" color="text.secondary">
            Delivery
          </Typography>
          <Typography variant="body2" sx={{ fontFamily: FONTS.mono }}>
            {order.deliveryFee ? formatPrice(order.deliveryFee) : "Free"}
          </Typography>
        </Box>
      </Box>

      <Box>
        <MonoLabel color="primary.main">/ Delivery to</MonoLabel>
        {/* saved at checkout as "name · phone · address, city · Notes: ..." */}
        {order.shippingAddress.split(" · ").map((line, i) => (
          <Typography key={i} variant="body2" sx={{ mt: 0.5 }}>
            {line}
          </Typography>
        ))}
      </Box>
    </Box>
  );
}
