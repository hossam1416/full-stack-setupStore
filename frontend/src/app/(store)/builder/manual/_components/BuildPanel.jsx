"use client";

import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Collapse,
  Skeleton,
  ToggleButton,
  ToggleButtonGroup,
  IconButton,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlined";
import PowerSettingsNewIcon from "@mui/icons-material/PowerSettingsNew";
import CloseIcon from "@mui/icons-material/Close";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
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
import { FIX_SLOT } from "./guide";

// The 3D drawing (three.js) is only downloaded when the user switches to 3D
const CaseBlueprint3D = dynamic(() => import("./CaseBlueprint3D"), {
  ssr: false,
  loading: () => <Skeleton variant="rounded" height={300} />,
});

// The build: on the side of the page (desktop) or in a sheet from the bottom (phone).
// The whole panel is the drop zone: a part dropped anywhere on it goes to its own slot.
// From the top: the problems (each with a Fix button), the drawing with the power button,
// the parts (✕ removes one), the price + Add to cart, the checks that passed, Save.
// Tips, power and CPU/GPU balance are under the steps on the page (BuildInsights).
// check: the answer of POST /builder/check-compatibility (null while nothing is chosen).
// power: "off" | "on" | "failed" (see the page).
export default function BuildPanel({
  parts,
  check,
  power,
  onPower,
  view,
  onView,
  dragging,
  onDrop,
  onRemove,
  onClear,
  onPickSlot,
}) {
  const components = toComponents(parts);
  const count = Object.keys(parts).length;
  const total = Object.values(parts).reduce((sum, p) => sum + p.price, 0);
  const problems = check?.checks.filter((c) => !c.compatible) ?? [];
  const passed = check?.checks.filter((c) => c.compatible) ?? [];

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
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          {count > 0 && (
            <Button size="small" color="inherit" onClick={onClear}>
              Clear
            </Button>
          )}
          <ToggleButtonGroup
            size="small"
            exclusive
            value={view}
            onChange={(_, next) => next && onView(next)}
            aria-label="Drawing"
          >
            <ToggleButton value="2d" sx={{ px: 1, py: 0.25, fontSize: 12 }}>
              2D
            </ToggleButton>
            <ToggleButton value="3d" sx={{ px: 1, py: 0.25, fontSize: 12 }}>
              3D
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
      </Box>

      {problems.length > 0 && <Problems problems={problems} onFix={onPickSlot} />}

      <Box sx={{ p: 1.5, borderBottom: HAIRLINE }}>
        {/* the 3D drawing is only to look at: clicking a part there does nothing */}
        {view === "3d" ? (
          <CaseBlueprint3D
            parts={parts}
            power={power}
            draggingSlot={dragging?.slot}
            conflicts={problems.map((c) => FIX_SLOT[c.pair]).filter(Boolean)}
          />
        ) : (
          <CaseBlueprint
            parts={parts}
            power={power}
            draggingSlot={dragging?.slot}
            onPickSlot={onPickSlot}
          />
        )}
        <PowerButton parts={parts} power={power} onPower={onPower} problems={problems.length} />
      </Box>

      {/* one line per part: the chosen one with ✕, or a dashed spot to drop one */}
      <Box sx={{ p: 1, borderBottom: HAIRLINE }}>
        {BUILDER_SLOTS.map((slot) => {
          const product = parts[slot.key];
          const target = dragging?.slot === slot.key;
          return (
            <Box
              key={slot.key}
              sx={{
                display: "grid",
                gridTemplateColumns: "104px minmax(0, 1fr) 30px",
                alignItems: "center",
                gap: 1,
                minHeight: 38,
                px: 1,
                borderRadius: 1,
                border: 1,
                borderStyle: target ? "dashed" : "solid",
                borderColor: target ? "primary.main" : "transparent",
                bgcolor: target ? tint() : "transparent",
              }}
            >
              <MonoLabel sx={{ fontSize: 11, whiteSpace: "nowrap" }}>{slot.label}</MonoLabel>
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
                <Tooltip title={`Remove ${slot.label.toLowerCase()}`}>
                  <IconButton
                    size="small"
                    onClick={() => onRemove(slot.key)}
                    aria-label={`Remove ${product.name}`}
                  >
                    <CloseIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Tooltip>
              )}
            </Box>
          );
        })}
      </Box>

      <Box sx={{ px: 2, py: 1.5, display: "grid", gap: 1.25 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <Typography fontWeight={700}>Total</Typography>
          <Typography sx={{ fontFamily: FONTS.mono, fontSize: 22 }}>
            <AnimatedNumber value={total} format={formatPrice} />
          </Typography>
        </Box>
        <AddAllToCart products={Object.values(parts)} />
      </Box>

      {passed.length > 0 && <PassedChecks checks={passed} />}

      <Box sx={{ p: 2, borderTop: HAIRLINE }}>
        <SaveBuild components={components} disabled={count === 0} />
      </Box>
    </Box>
  );
}

// What's wrong, in red, at the top of the panel. "Fix" opens the step to change.
// A new problem slides in; a fixed one fades out.
function Problems({ problems, onFix }) {
  return (
    <Box sx={{ px: 2, py: 1.5, borderBottom: HAIRLINE, bgcolor: tint(0.06, "error") }}>
      <MonoLabel color="error.main">
        / {problems.length} {problems.length === 1 ? "problem" : "problems"} to fix
      </MonoLabel>
      <AnimatePresence initial={false}>
        {problems.map((c) => (
          <motion.div
            key={c.pair}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            style={{ overflow: "hidden" }}
          >
            <Box sx={{ display: "flex", gap: 1, alignItems: "flex-start", mt: 1 }}>
              <ErrorOutlineIcon sx={{ fontSize: 18, color: "error.main", mt: "2px" }} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" fontWeight={600}>
                  {c.pair}
                </Typography>
                <Typography variant="caption" color="error.main">
                  {c.reason}
                </Typography>
              </Box>
              {FIX_SLOT[c.pair] && (
                <Button size="small" color="error" onClick={() => onFix(FIX_SLOT[c.pair])}>
                  Fix
                </Button>
              )}
            </Box>
          </motion.div>
        ))}
      </AnimatePresence>
    </Box>
  );
}

// Under the drawing: turn the PC on. It needs a motherboard, a CPU and a power supply.
// With problems it "fails": the drawing flashes red and the message says why.
function PowerButton({ parts, power, onPower, problems }) {
  const ready = parts.motherboard && parts.cpu && parts.psu;
  const on = power === "on";

  const message = !ready
    ? "Add a motherboard, a CPU and a power supply to turn it on"
    : power === "failed"
      ? problems === 1
        ? "It won't start: fix the problem above"
        : "It won't start: fix the problems above"
      : on
        ? "Running: fans spinning, air flowing front to back"
        : "Press to turn your build on";

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mt: 1 }}>
      <Tooltip title={on ? "Turn off" : "Turn on"}>
        <span>
          <IconButton
            onClick={onPower}
            disabled={!ready}
            aria-pressed={on}
            aria-label={on ? "Turn the PC off" : "Turn the PC on"}
            sx={{
              border: 2,
              borderColor: on ? "success.main" : power === "failed" ? "error.main" : "divider",
              color: on ? "success.main" : power === "failed" ? "error.main" : "text.secondary",
              boxShadow: on
                ? "0 0 12px rgba(var(--mui-palette-success-mainChannel) / 0.6)"
                : "none",
              transition: "all 0.3s",
            }}
          >
            <PowerSettingsNewIcon />
          </IconButton>
        </span>
      </Tooltip>
      <Typography
        variant="caption"
        color={power === "failed" ? "error.main" : on ? "success.main" : "text.secondary"}
      >
        {message}
      </Typography>
    </Box>
  );
}

// "✓ 6 checks passed": closed by default, opens to list them
function PassedChecks({ checks }) {
  const [open, setOpen] = useState(false);

  return (
    <Box sx={{ borderTop: HAIRLINE }}>
      <ButtonBase
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        sx={{ width: "100%", justifyContent: "space-between", px: 2, py: 1.5 }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <CheckCircleOutlineIcon sx={{ fontSize: 18, color: "success.main" }} />
          <Typography variant="body2" fontWeight={600}>
            {checks.length} compatibility {checks.length === 1 ? "check" : "checks"} passed
          </Typography>
        </Box>
        <ExpandMoreIcon
          sx={{
            fontSize: 20,
            color: "text.secondary",
            transition: "transform 0.2s",
            transform: open ? "rotate(180deg)" : "none",
          }}
        />
      </ButtonBase>
      <Collapse in={open}>
        <Box sx={{ px: 2, pb: 1.5, display: "grid", gap: 0.75 }}>
          {checks.map((c) => (
            <Box key={c.pair}>
              <Typography variant="body2" fontWeight={600}>
                {c.pair}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {c.reason}
              </Typography>
            </Box>
          ))}
        </Box>
      </Collapse>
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
      <Box sx={{ display: "flex", gap: 1 }}>
        <TextField
          size="small"
          placeholder="Name, e.g. Gaming 1440p"
          value={name}
          onChange={(e) => setName(e.target.value)}
          slotProps={{ htmlInput: { "aria-label": "Build name" } }}
        />
        <Button
          type="submit"
          variant="outlined"
          disabled={disabled || !name.trim()}
          loading={state.saving}
          sx={{ flexShrink: 0 }}
        >
          Save
        </Button>
      </Box>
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
