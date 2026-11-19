"use client";

import { useState } from "react";
import Link from "next/link";
import { Box, ButtonBase, Collapse, Typography } from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import MonoLabel from "@/components/MonoLabel";
import OrderProgress from "@/components/OrderProgress";
import { ImagePlaceholder } from "@/components/CategoryIcon";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { HAIRLINE, tint } from "@/theme/patterns";

// One order: a summary row you can open to see the items and the delivery details.
//   #A1B2C3 · 12 Nov 2026                    JOD 1,249.00  ⌄
//   Ryzen 7 7800X3D, RTX 4070 + 2 more
//   pending ──── shipped ──── delivered
export default function OrderCard({ order, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const detailsId = `order-${order._id}`;

  return (
    <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.paper" }}>
      <ButtonBase
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={detailsId}
        sx={{
          display: "block",
          width: "100%",
          textAlign: "left",
          p: { xs: 2, sm: 3 },
          "&:hover .order-number": { color: "primary.main" },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 2 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", columnGap: 1.5 }}>
              <Typography
                className="order-number"
                sx={{ fontFamily: FONTS.mono, fontWeight: 600, transition: "color 0.2s" }}
              >
                #{order._id.slice(-6).toUpperCase()}
              </Typography>
              <MonoLabel>
                {formatDate(order.createdAt)} · {itemCount} {itemCount === 1 ? "item" : "items"}
              </MonoLabel>
            </Box>
            <Typography variant="body2" color="text.secondary" noWrap sx={{ mt: 0.5 }}>
              {summarizeItems(order.items)}
            </Typography>
          </Box>

          <Typography sx={{ fontFamily: FONTS.mono, fontSize: 17, whiteSpace: "nowrap" }}>
            {formatPrice(order.totalPrice)}
          </Typography>
          <ExpandMoreIcon
            sx={{
              color: "text.secondary",
              transition: "transform 0.2s",
              transform: open ? "rotate(180deg)" : "none",
            }}
          />
        </Box>

        <Box sx={{ mt: 2.5 }}>
          <OrderProgress status={order.status} maxWidth={420} />
        </Box>
      </ButtonBase>

      <Collapse in={open} id={detailsId}>
        <Box
          sx={{ borderTop: HAIRLINE, display: "grid", gridTemplateColumns: { md: "1fr 260px" } }}
        >
          <Box sx={{ p: { xs: 2, sm: 3 } }}>
            <MonoLabel color="primary.main">/ Items</MonoLabel>
            {order.items.map((item, i) => (
              <OrderItem key={i} item={item} />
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
          </Box>

          <Box
            sx={{
              p: { xs: 2, sm: 3 },
              borderTop: { xs: HAIRLINE, md: "none" },
              borderLeft: { xs: "none", md: HAIRLINE },
              display: "flex",
              flexDirection: "column",
              gap: 3,
            }}
          >
            <DeliveryTo address={order.shippingAddress} />
            <Payment status={order.status} total={order.totalPrice} />
          </Box>
        </Box>
      </Collapse>
    </Box>
  );
}

// Photo, name (a link while the product still exists), qty × price, line total.
// Name, price and photo are the ones saved with the order, not today's.
function OrderItem({ item }) {
  const { product } = item;
  const name = item.nameAtPurchase ?? product?.name ?? "Product removed";
  const image = item.imageAtPurchase ?? product?.images?.[0];

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "48px 1fr auto",
        alignItems: "center",
        gap: 2,
        py: 1.5,
        "& + &": { borderTop: HAIRLINE },
      }}
    >
      <Box
        sx={{
          width: 48,
          height: 48,
          border: 1,
          borderColor: "divider",
          borderRadius: 1,
          overflow: "hidden",
        }}
      >
        {image ? (
          <Box
            component="img"
            src={image}
            alt=""
            sx={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <ImagePlaceholder iconSize={20} />
        )}
      </Box>

      <Box sx={{ minWidth: 0 }}>
        {product?.slug ? (
          <Typography
            component={Link}
            href={`/products/${product.slug}`}
            variant="body2"
            fontWeight={600}
            sx={{
              display: "block",
              color: "text.primary",
              textDecoration: "none",
              "&:hover": { color: "primary.main" },
            }}
          >
            {name}
          </Typography>
        ) : (
          <Typography variant="body2" fontWeight={600}>
            {name}
          </Typography>
        )}
        <MonoLabel sx={{ textTransform: "none" }}>
          {item.quantity} × {formatPrice(item.priceAtPurchase)}
        </MonoLabel>
      </Box>

      <Typography variant="body2" sx={{ fontFamily: FONTS.mono }}>
        {formatPrice(item.priceAtPurchase * item.quantity)}
      </Typography>
    </Box>
  );
}

// The address is saved at checkout as one text: "name · phone · address, city · Notes: ..."
// Shown as: the name, then phone and address each with an icon, then the note.
function DeliveryTo({ address }) {
  const [name, phone, place, ...rest] = address.split(" · ");
  const note = rest.join(" · ").replace(/^Notes:\s*/, "");

  return (
    <Box>
      <MonoLabel color="primary.main">/ Delivery to</MonoLabel>
      <Typography fontWeight={600} sx={{ mt: 1.25, mb: 1 }}>
        {name}
      </Typography>
      <Box sx={{ display: "grid", gap: 0.75 }}>
        {phone && (
          <DetailLine icon={<PhoneOutlinedIcon />}>
            <Box component="span" sx={{ fontFamily: FONTS.mono }}>
              {phone}
            </Box>
          </DetailLine>
        )}
        {place && <DetailLine icon={<PlaceOutlinedIcon />}>{place}</DetailLine>}
      </Box>
      {note && (
        <Box sx={{ mt: 1.5, pl: 1.5, borderLeft: 2, borderColor: "divider" }}>
          <MonoLabel sx={{ fontSize: 11 }}>Note</MonoLabel>
          <Typography variant="body2" color="text.secondary">
            {note}
          </Typography>
        </Box>
      )}
    </Box>
  );
}

function DetailLine({ icon, children }) {
  return (
    <Box
      sx={{
        display: "flex",
        gap: 1,
        alignItems: "flex-start",
        "& svg": { fontSize: 18, color: "text.secondary", mt: "1px", flexShrink: 0 },
      }}
    >
      {icon}
      <Typography variant="body2">{children}</Typography>
    </Box>
  );
}

// Cash on delivery, and what that means for this order right now
const PAYMENT_STATE = {
  pending: "Due on delivery",
  shipped: "Due on delivery",
  delivered: "Paid",
  cancelled: "Nothing to pay",
};

function Payment({ status, total }) {
  const cancelled = status === "cancelled";

  return (
    <Box>
      <MonoLabel color="primary.main">/ Payment</MonoLabel>
      <Box sx={{ mt: 1.25, border: 1, borderColor: "divider", borderRadius: 1 }}>
        <Box sx={{ px: 1.5, py: 1.25 }}>
          <DetailLine icon={<PaymentsOutlinedIcon />}>Cash on delivery</DetailLine>
        </Box>
        <Box
          sx={{
            px: 1.5,
            py: 1,
            borderTop: HAIRLINE,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            gap: 1,
            bgcolor: status === "delivered" ? tint(0.08, "success") : tint(0.04),
          }}
        >
          <MonoLabel
            color={status === "delivered" ? "success.main" : "text.secondary"}
            sx={{ fontSize: 11 }}
          >
            {PAYMENT_STATE[status]}
          </MonoLabel>
          <Typography
            sx={{
              fontFamily: FONTS.mono,
              fontSize: 15,
              color: cancelled ? "text.disabled" : "text.primary",
              textDecoration: cancelled ? "line-through" : "none",
            }}
          >
            {formatPrice(total)}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}

// "Ryzen 7 7800X3D, RTX 4070 + 2 more"
function summarizeItems(items) {
  const names = items.map((item) => item.nameAtPurchase ?? item.product?.name ?? "Product");
  const shown = names.slice(0, 2).join(", ");
  return names.length > 2 ? `${shown} + ${names.length - 2} more` : shown;
}

// "12 Nov 2026"
const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
