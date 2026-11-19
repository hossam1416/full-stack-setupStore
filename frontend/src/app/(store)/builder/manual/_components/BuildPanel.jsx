"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Alert, Box, Button, IconButton, TextField, Tooltip, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlined";
import { buildService } from "@/services/buildService";
import { useShop } from "@/context/ShopContext";
import MonoLabel from "@/components/MonoLabel";
import AnimatedNumber from "@/components/AnimatedNumber";
import { BUILDER_SLOTS } from "@/utils/builderSlots";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { HAIRLINE, tint } from "@/theme/patterns";
import { toComponents } from "../../_components/draft";
import CaseBlueprint from "./CaseBlueprint";

// The build: on the side of the page (desktop) or in a sheet from the bottom (phone).
// The whole panel is the drop zone: a part dropped anywhere on it goes to its own slot.
// Below the parts: price, power, CPU/GPU balance, compatibility, and Save / Add to cart.
// check: the answer of POST /builder/check-compatibility (null while nothing is chosen).
export default function BuildPanel({
  parts,
  check,
  dragging,
  onDrop,
  onRemove,
  onClear,
  onPickSlot,
}) {
  const components = toComponents(parts);
  const count = Object.keys(parts).length;
  const total = Object.values(parts).reduce((sum, p) => sum + p.price, 0);

  return (
    <Box
      onDragOver={(e) => dragging && e.preventDefault()} // allows dropping here
      onDrop={(e) => {
        e.preventDefault();
        onDrop();
      }}
      sx={{
        border: 1,
        borderColor: dragging ? "primary.main" : "divider",
        borderRadius: 1,
        bgcolor: "background.paper",
        transition: "border-color 0.2s",
      }}
    >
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
        <MonoLabel color="primary.main">
          / Your build · {count}/{BUILDER_SLOTS.length}
        </MonoLabel>
        {count > 0 && (
          <Button size="small" color="inherit" onClick={onClear}>
            Clear
          </Button>
        )}
      </Box>

      <Box sx={{ p: 1.5, borderBottom: HAIRLINE }}>
        <CaseBlueprint parts={parts} draggingSlot={dragging?.slot} onPickSlot={onPickSlot} />
      </Box>

      {/* one line per slot: the chosen part, or a dashed spot to drop one */}
      <Box sx={{ p: 1 }}>
        {BUILDER_SLOTS.map((slot) => {
          const product = parts[slot.key];
          const target = dragging?.slot === slot.key;
          return (
            <Box
              key={slot.key}
              sx={{
                display: "grid",
                gridTemplateColumns: "84px 1fr auto",
                alignItems: "center",
                gap: 1,
                minHeight: 40,
                px: 1,
                borderRadius: 1,
                border: 1,
                borderStyle: target ? "dashed" : "solid",
                borderColor: target ? "primary.main" : "transparent",
                bgcolor: target ? tint() : "transparent",
              }}
            >
              <MonoLabel sx={{ fontSize: 11 }}>{slot.label}</MonoLabel>
              {product ? (
                <Typography variant="body2" fontWeight={600} noWrap title={product.name}>
                  {product.name}
                </Typography>
              ) : (
                <Typography variant="body2" color="text.disabled">
                  {target ? "Drop it here" : "—"}
                </Typography>
              )}
              {product && (
                <Tooltip title="Remove">
                  <IconButton size="small" onClick={() => onRemove(slot.key)}>
                    <CloseIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Tooltip>
              )}
            </Box>
          );
        })}
      </Box>

      <Box sx={{ px: 2, py: 1.5, borderTop: HAIRLINE }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <Typography fontWeight={700}>Total</Typography>
          <Typography sx={{ fontFamily: FONTS.mono, fontSize: 22 }}>
            <AnimatedNumber value={total} format={formatPrice} />
          </Typography>
        </Box>
      </Box>

      {check?.estimatedPower > 0 && <PowerMeter check={check} psu={parts.psu} />}
      {check?.performance && <Balance performance={check.performance} />}
      {check?.checks.length > 0 && <Checks checks={check.checks} />}

      <Box sx={{ p: 2, borderTop: HAIRLINE, display: "grid", gap: 1 }}>
        <SaveBuild components={components} disabled={count === 0} />
        <AddAllToCart products={Object.values(parts)} />
      </Box>
    </Box>
  );
}

// How much power the build uses, against the chosen power supply:
//   ≈ 480W of 650W  [██████░░░░]
// Green under 80% of the PSU, orange up to 100%, red above. Without a PSU: what to look for.
function PowerMeter({ check, psu }) {
  const wattage = psu?.specs?.Wattage;
  const used = wattage ? check.estimatedPower / wattage : 0;
  const color = used > 1 ? "error.main" : used > 0.8 ? "warning.main" : "success.main";

  return (
    <Box sx={{ px: 2, py: 1.5, borderTop: HAIRLINE }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.75 }}>
        <MonoLabel color="primary.main">/ Power</MonoLabel>
        <MonoLabel sx={{ textTransform: "none" }}>
          ≈ {check.estimatedPower}W{wattage ? ` of ${wattage}W` : ""}
        </MonoLabel>
      </Box>
      {wattage ? (
        <Bar value={used} color={color} />
      ) : (
        <Typography variant="caption" color="text.secondary">
          Pick a power supply of at least {check.recommendedWattage}W
        </Typography>
      )}
    </Box>
  );
}

// CPU and GPU strength side by side (0-100, the strongest in the store = 100).
// A big gap means one part waits for the other.
const BALANCE_GAP = 30;

function Balance({ performance }) {
  const { cpu, gpu } = performance;
  if (cpu === null || gpu === null) return null;

  let verdict = { text: "CPU and graphics card are well matched", color: "success.main" };
  if (gpu - cpu > BALANCE_GAP) {
    verdict = { text: "The CPU may hold this graphics card back", color: "warning.main" };
  } else if (cpu - gpu > BALANCE_GAP) {
    verdict = { text: "The graphics card is the weak part of this build", color: "warning.main" };
  }

  return (
    <Box sx={{ px: 2, py: 1.5, borderTop: HAIRLINE, display: "grid", gap: 0.75 }}>
      <MonoLabel color="primary.main">/ Balance</MonoLabel>
      {[
        ["CPU", cpu],
        ["GPU", gpu],
      ].map(([label, score]) => (
        <Box
          key={label}
          sx={{
            display: "grid",
            gridTemplateColumns: "36px 1fr 36px",
            gap: 1,
            alignItems: "center",
          }}
        >
          <MonoLabel sx={{ fontSize: 11 }}>{label}</MonoLabel>
          <Bar value={score / 100} color="primary.main" />
          <MonoLabel sx={{ fontSize: 11, textAlign: "right" }}>{Math.round(score)}</MonoLabel>
        </Box>
      ))}
      <Typography variant="caption" color={verdict.color}>
        {verdict.text}
      </Typography>
    </Box>
  );
}

// A thin bar filled to `value` (0-1); it slides to its new length when the value changes
function Bar({ value, color }) {
  return (
    <Box sx={{ height: 6, borderRadius: 3, bgcolor: "divider", overflow: "hidden" }}>
      <Box
        sx={{
          height: "100%",
          width: `${Math.min(value, 1) * 100}%`,
          bgcolor: color,
          transition: "width 0.4s ease-out",
        }}
      />
    </Box>
  );
}

// ✓ / ✗ per compatibility check; a new check slides in when a part is added
function Checks({ checks }) {
  return (
    <Box sx={{ px: 2, py: 1.5, borderTop: HAIRLINE }}>
      <MonoLabel color="primary.main">/ Compatibility</MonoLabel>
      <AnimatePresence initial={false}>
        {checks.map((c) => (
          <motion.div
            key={c.pair}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
              {c.compatible ? (
                <CheckCircleOutlineIcon sx={{ fontSize: 18, color: "success.main", mt: "1px" }} />
              ) : (
                <ErrorOutlineIcon sx={{ fontSize: 18, color: "error.main", mt: "1px" }} />
              )}
              <Box>
                <Typography variant="body2" fontWeight={600}>
                  {c.pair}
                </Typography>
                <Typography
                  variant="caption"
                  color={c.compatible ? "text.secondary" : "error.main"}
                >
                  {c.reason}
                </Typography>
              </Box>
            </Box>
          </motion.div>
        ))}
      </AnimatePresence>
    </Box>
  );
}

// Name field + Save. A saved build appears in /account/builds.
function SaveBuild({ components, disabled }) {
  const [name, setName] = useState("");
  const [state, setState] = useState({ saving: false, saved: false, error: "" });

  async function save(e) {
    e.preventDefault();
    setState({ saving: true, saved: false, error: "" });
    try {
      await buildService.save(name, components);
      setState({ saving: false, saved: true, error: "" });
    } catch (err) {
      setState({ saving: false, saved: false, error: err.message });
    }
  }

  if (state.saved) {
    return (
      <Alert
        severity="success"
        action={
          <Button component={Link} href="/account/builds" color="inherit" size="small">
            View
          </Button>
        }
      >
        Build saved
      </Alert>
    );
  }

  return (
    <Box component="form" onSubmit={save} sx={{ display: "grid", gap: 1 }}>
      {state.error && <Alert severity="error">{state.error}</Alert>}
      <TextField
        size="small"
        placeholder="Build name, e.g. Gaming 1440p"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <Button
        type="submit"
        variant="outlined"
        disabled={disabled || !name.trim()}
        loading={state.saving}
      >
        Save build
      </Button>
    </Box>
  );
}

// Adds every in-stock part to the cart, one after another
function AddAllToCart({ products }) {
  const { addToCart } = useShop();
  const [state, setState] = useState({ status: "idle", added: 0 });
  const available = products.filter((p) => p.stock > 0);

  async function addAll() {
    setState({ status: "adding", added: 0 });
    let added = 0;
    for (const product of available) {
      try {
        await addToCart(product._id);
        added += 1;
      } catch {
        // e.g. the cart already holds all the stock: skip it
      }
    }
    setState({ status: "done", added });
  }

  if (state.status === "done") {
    return (
      <Button component={Link} href="/cart" variant="contained" color="success">
        Added {state.added} to cart · Go to cart
      </Button>
    );
  }

  return (
    <Button
      variant="contained"
      onClick={addAll}
      loading={state.status === "adding"}
      disabled={available.length === 0}
    >
      Add all to cart
    </Button>
  );
}
