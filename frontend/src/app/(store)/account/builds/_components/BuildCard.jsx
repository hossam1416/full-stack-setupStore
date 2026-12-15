"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  Tooltip,
  Typography,
} from "@mui/material";
import AddShoppingCartOutlinedIcon from "@mui/icons-material/AddShoppingCartOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import { useShop } from "@/context/ShopContext";
import MonoLabel from "@/components/MonoLabel";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { HAIRLINE } from "@/theme/patterns";
import { BUILDER_SLOTS as SLOTS } from "@/utils/builderSlots";
import { saveDraft } from "@/app/(store)/builder/_components/draft";

export default function BuildCard({ build, onDelete }) {
  const parts = SLOTS.map((slot) => ({ ...slot, product: build.components?.[slot.key] }));
  const chosen = parts.filter((part) => part.product);
  // prices may change after the build is saved
  const priceNow = chosen.reduce((sum, part) => sum + part.product.price, 0);
  const priceChanged = Math.abs(priceNow - build.totalPrice) >= 0.01;

  return (
    <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.paper" }}>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 2,
          p: { xs: 2, sm: 3 },
          borderBottom: HAIRLINE,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h5" sx={{ overflowWrap: "anywhere" }}>
            {build.name}
          </Typography>
          <MonoLabel>
            saved {formatDate(build.createdAt)} · {chosen.length} / {SLOTS.length} parts
          </MonoLabel>
        </Box>
        <Box sx={{ textAlign: "right" }}>
          <Typography sx={{ fontFamily: FONTS.mono, fontSize: 20 }}>
            {formatPrice(priceNow)}
          </Typography>
          {priceChanged && (
            <MonoLabel
              sx={{ textTransform: "none" }}
              color={priceNow < build.totalPrice ? "success.main" : "text.secondary"}
            >
              was {formatPrice(build.totalPrice)} when saved
            </MonoLabel>
          )}
        </Box>
      </Box>

      <Box component="dl" sx={{ m: 0, px: { xs: 2, sm: 3 }, py: 1 }}>
        {parts.map((part) => (
          <PartRow key={part.key} part={part} />
        ))}
      </Box>

      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          p: { xs: 2, sm: 3 },
          borderTop: HAIRLINE,
        }}
      >
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          <OpenInBuilder parts={chosen} />
          <AddBuildToCart products={chosen.map((part) => part.product)} />
        </Box>
        <DeleteBuild name={build.name} onConfirm={onDelete} />
      </Box>
    </Box>
  );
}

function PartRow({ part }) {
  const { label, product } = part;

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr auto", sm: "120px 1fr auto" },
        alignItems: "baseline",
        columnGap: 2,
        py: 1.25,
        "& + &": { borderTop: HAIRLINE },
      }}
    >
      <MonoLabel component="dt" sx={{ gridColumn: { xs: "1 / -1", sm: "auto" } }}>
        {label}
      </MonoLabel>

      <Box component="dd" sx={{ m: 0, minWidth: 0 }}>
        {product ? (
          <>
            <Typography
              component={Link}
              href={`/products/${product.slug}`}
              variant="body2"
              fontWeight={600}
              sx={{
                color: "text.primary",
                textDecoration: "none",
                "&:hover": { color: "primary.main" },
              }}
            >
              {product.name}
            </Typography>
            {product.stock === 0 && (
              <MonoLabel color="error.main" sx={{ ml: 1, fontSize: 11 }}>
                out of stock
              </MonoLabel>
            )}
          </>
        ) : (
          <Typography variant="body2" color="text.disabled">
            Not chosen
          </Typography>
        )}
      </Box>

      <Typography variant="body2" sx={{ fontFamily: FONTS.mono, whiteSpace: "nowrap" }}>
        {product ? formatPrice(product.price) : "—"}
      </Typography>
    </Box>
  );
}

function OpenInBuilder({ parts }) {
  const router = useRouter();
  return (
    <Button
      variant="outlined"
      onClick={() => {
        saveDraft(Object.fromEntries(parts.map((part) => [part.key, part.product])));
        router.push("/builder/manual");
      }}
    >
      Open in builder
    </Button>
  );
}

function AddBuildToCart({ products }) {
  const { addToCart } = useShop();
  const [state, setState] = useState({ status: "idle", added: 0 });
  const available = products.filter((product) => product.stock > 0);

  async function addAll() {
    setState({ status: "adding", added: 0 });
    let added = 0;
    for (const product of available) {
      try {
        await addToCart(product._id);
        added += 1;
      } catch {
        // skip it if there is not enough stock
      }
    }
    setState({ status: "done", added });
  }

  if (state.status === "done") {
    return (
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <MonoLabel color="success.main" sx={{ textTransform: "none" }}>
          Added {state.added} {state.added === 1 ? "part" : "parts"} to cart
        </MonoLabel>
        <Button component={Link} href="/cart" size="small" variant="outlined">
          Go to cart
        </Button>
      </Box>
    );
  }

  return (
    <Button
      variant="contained"
      startIcon={<AddShoppingCartOutlinedIcon />}
      onClick={addAll}
      loading={state.status === "adding"}
      disabled={available.length === 0}
    >
      Add {available.length} {available.length === 1 ? "part" : "parts"} to cart
    </Button>
  );
}

function DeleteBuild({ name, onConfirm }) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function confirm() {
    setDeleting(true);
    try {
      await onConfirm();
    } finally {
      setDeleting(false);
      setOpen(false);
    }
  }

  return (
    <>
      <Tooltip title="Delete build">
        <IconButton onClick={() => setOpen(true)} aria-label={`Delete ${name}`}>
          <DeleteOutlineOutlinedIcon />
        </IconButton>
      </Tooltip>

      <Dialog open={open} onClose={() => !deleting && setOpen(false)}>
        <DialogTitle>Delete “{name}”?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            The build is removed from your account. The products stay in the store.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)} disabled={deleting}>
            Cancel
          </Button>
          <Button onClick={confirm} color="error" variant="contained" loading={deleting}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
