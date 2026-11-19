"use client";

import { useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  ButtonBase,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Skeleton,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CheckIcon from "@mui/icons-material/Check";
import SearchIcon from "@mui/icons-material/Search";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { useApi } from "@/hooks/useApi";
import { buildService } from "@/services/buildService";
import MonoLabel from "@/components/MonoLabel";
import { ImagePlaceholder } from "@/components/CategoryIcon";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { HAIRLINE } from "@/theme/patterns";

const CARD_WIDTH = 220;
const GAP = 12;

// The specs worth seeing on a card, per slot ("AM5 · 6 cores")
const SUMMARY = {
  cpu: (s) => [s.Socket, s.Cores && `${s.Cores} cores`],
  cooler: (s) => [s.Type, s["Max TDP"] && `${s["Max TDP"]}W`],
  motherboard: (s) => [s.Socket, s["Form Factor"]],
  ram: (s) => [s.Type, s.Capacity && `${s.Capacity}GB`],
  gpu: (s) => [s.VRAM && `${s.VRAM}GB`, s.Length && `${s.Length}mm`],
  storage: (s) => [s.Interface, s.Capacity && `${s.Capacity}GB`],
  psu: (s) => [s.Wattage && `${s.Wattage}W`, s.Efficiency],
  case: (s) => [s["Supported Form Factors"]?.join(" / ")],
};

// One slot of the build. Closed: a single line with the chosen part.
// Open: the parts of the slot in a row, to drag onto the build or add with +.
// components: the parts chosen in the OTHER slots, to check each option against.
export default function SlotRow({ slot, chosen, open, onToggle, ...optionsProps }) {
  const ref = useRef(null);
  const firstRender = useRef(true);

  // Bring the row into view when it opens (not on page load)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (open) ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [open]);

  return (
    <Box
      ref={ref}
      component="section"
      sx={{
        scrollMarginTop: 80, // stop below the sticky header
        border: 1,
        borderColor: open ? "primary.main" : "divider",
        borderRadius: 1,
        bgcolor: "background.paper",
        transition: "border-color 0.2s",
      }}
    >
      <ButtonBase
        onClick={onToggle}
        aria-expanded={open}
        sx={{
          width: "100%",
          justifyContent: "flex-start",
          gap: 2,
          px: 2,
          py: 1.5,
          textAlign: "left",
        }}
      >
        <MonoLabel color={chosen ? "success.main" : "primary.main"}>
          {chosen ? (
            <CheckIcon sx={{ fontSize: 14, verticalAlign: "-2px" }} />
          ) : (
            <Box
              component="span"
              sx={{
                display: "inline-block",
                width: 10,
                height: 10,
                border: 1.5,
                borderRadius: "50%",
              }}
            />
          )}
        </MonoLabel>
        <Typography fontWeight={700} sx={{ width: { sm: 120 }, flexShrink: 0 }}>
          {slot.label}
        </Typography>
        <Typography
          variant="body2"
          noWrap
          color={chosen ? "text.primary" : "text.secondary"}
          sx={{ flex: 1, minWidth: 0 }}
        >
          {chosen ? chosen.name : `Choose a ${slot.label.toLowerCase()}`}
        </Typography>
        {chosen && (
          <Typography
            variant="body2"
            sx={{ fontFamily: FONTS.mono, display: { xs: "none", sm: "block" } }}
          >
            {formatPrice(chosen.price)}
          </Typography>
        )}
        <ExpandMoreIcon
          sx={{
            color: "text.secondary",
            transition: "transform 0.2s",
            transform: open ? "rotate(180deg)" : "none",
          }}
        />
      </ButtonBase>

      {open && <SlotOptions slot={slot} chosen={chosen} {...optionsProps} />}
    </Box>
  );
}

// The open part of a row: search, "compatible only", the parts.
// Loads only while open, and again whenever a part in another slot changes.
function SlotOptions({
  slot,
  chosen,
  components,
  recommendedWattage,
  onChoose,
  onDragStart,
  onDragEnd,
}) {
  const railRef = useRef(null);
  const [search, setSearch] = useState("");
  const [compatibleOnly, setCompatibleOnly] = useState(true);

  const { data, loading } = useApi(() => buildService.options(slot.key, components), [components]);

  const query = search.trim().toLowerCase();
  const matching = (data ?? []).filter(
    (p) => !query || `${p.name} ${p.brand ?? ""}`.toLowerCase().includes(query),
  );
  // compatible parts first (each group stays cheapest first)
  const sorted = [...matching].sort((a, b) => b.compatible - a.compatible);
  const shown = compatibleOnly ? sorted.filter((p) => p.compatible) : sorted;
  const hiddenCount = sorted.length - shown.length;

  const scroll = (direction) =>
    railRef.current?.scrollBy({ left: direction * (CARD_WIDTH + GAP) * 2, behavior: "smooth" });

  return (
    <Box sx={{ px: 2, pb: 2, borderTop: HAIRLINE }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1.5, py: 1.5 }}>
        <TextField
          size="small"
          placeholder={`Search ${slot.label.toLowerCase()}...`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ width: { xs: "100%", sm: 240 } }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
        <FormControlLabel
          control={
            <Switch
              size="small"
              checked={compatibleOnly}
              onChange={(e) => setCompatibleOnly(e.target.checked)}
            />
          }
          label={<Typography variant="body2">Compatible only</Typography>}
        />
        <Box sx={{ flex: 1 }} />
        <Box sx={{ display: { xs: "none", sm: "flex" }, gap: 0.5 }}>
          <IconButton size="small" onClick={() => scroll(-1)} aria-label="Scroll left">
            <ChevronLeftIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" onClick={() => scroll(1)} aria-label="Scroll right">
            <ChevronRightIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      {slot.key === "psu" && recommendedWattage > 0 && (
        <Typography variant="body2" sx={{ mb: 1.5 }}>
          Your build needs about <b>{recommendedWattage}W</b> (with headroom). Power supplies with
          enough are marked <MonoLabel color="success.main">enough</MonoLabel>.
        </Typography>
      )}

      <Box
        ref={railRef}
        sx={{
          display: "grid",
          gridAutoFlow: "column",
          gridAutoColumns: CARD_WIDTH,
          gap: `${GAP}px`,
          overflowX: "auto",
          scrollSnapType: "x mandatory",
          pb: 1,
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": { display: "none" },
          "& > *": { scrollSnapAlign: "start" },
          opacity: loading && data ? 0.6 : 1, // fade while re-checking
          transition: "opacity 0.2s",
        }}
      >
        {!data
          ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} variant="rounded" height={230} />)
          : shown.map((product) => (
              <PartCard
                key={product._id}
                product={product}
                slot={slot}
                selected={chosen?._id === product._id}
                enough={
                  slot.key === "psu" &&
                  recommendedWattage > 0 &&
                  product.specs?.Wattage >= recommendedWattage
                }
                onChoose={() => onChoose(slot.key, product)}
                onDragStart={() => onDragStart(slot.key, product)}
                onDragEnd={onDragEnd}
              />
            ))}
      </Box>

      {data && shown.length === 0 && (
        <Typography color="text.secondary" sx={{ py: 2 }}>
          {query ? "No part matches your search." : "Nothing here fits the parts you picked."}
        </Typography>
      )}
      {data && compatibleOnly && hiddenCount > 0 && (
        <Button size="small" onClick={() => setCompatibleOnly(false)} sx={{ mt: 0.5 }}>
          Show {hiddenCount} that don&apos;t fit
        </Button>
      )}
    </Box>
  );
}

// Photo, name, key specs, price, and + (or ✓ when it's in the build).
// Draggable when in stock. An incompatible part is faded and shows its first issue.
function PartCard({ product, slot, selected, enough, onChoose, onDragStart, onDragEnd }) {
  const inStock = product.stock > 0;
  const image = product.images?.[0];
  const summary = SUMMARY[slot.key](product.specs ?? {})
    .filter(Boolean)
    .join(" · ");

  return (
    <Box
      draggable={inStock}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "copy";
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      sx={{
        display: "flex",
        flexDirection: "column",
        border: 1,
        borderColor: selected ? "primary.main" : product.compatible ? "divider" : "error.main",
        borderRadius: 1,
        bgcolor: "background.paper",
        overflow: "hidden",
        cursor: inStock ? "grab" : "default",
        opacity: product.compatible && inStock ? 1 : 0.55,
        transition: "border-color 0.2s, opacity 0.2s",
        "&:hover": { borderColor: "primary.main", opacity: 1 },
      }}
    >
      <Box sx={{ aspectRatio: "16 / 10", borderBottom: HAIRLINE, pointerEvents: "none" }}>
        {image ? (
          <Box
            component="img"
            src={image}
            alt=""
            sx={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <ImagePlaceholder category={{ builderSlot: slot.key }} iconSize={32} />
        )}
      </Box>

      <Box sx={{ p: 1.5, flex: 1, display: "flex", flexDirection: "column", gap: 0.5 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}>
          <MonoLabel sx={{ fontSize: 11 }}>{product.brand}</MonoLabel>
          {enough && (
            <MonoLabel color="success.main" sx={{ fontSize: 11 }}>
              enough
            </MonoLabel>
          )}
        </Box>
        <Typography
          variant="body2"
          fontWeight={600}
          title={product.name}
          sx={{
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            minHeight: 40,
          }}
        >
          {product.name}
        </Typography>
        {summary && <MonoLabel sx={{ textTransform: "none", fontSize: 11 }}>{summary}</MonoLabel>}
        {!product.compatible && (
          <Typography variant="caption" color="error.main" sx={{ lineHeight: 1.3 }}>
            {product.issues[0]}
          </Typography>
        )}

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            mt: "auto",
            pt: 1,
          }}
        >
          <Typography sx={{ fontFamily: FONTS.mono, fontSize: 14 }}>
            {inStock ? formatPrice(product.price) : "Out of stock"}
          </Typography>
          <Tooltip title={selected ? "In your build" : `Use as ${slot.label}`}>
            <span>
              <ButtonBase
                onClick={onChoose}
                disabled={!inStock || selected}
                aria-label={`Use ${product.name} as ${slot.label}`}
                sx={{
                  width: 30,
                  height: 30,
                  borderRadius: 1,
                  border: 1,
                  borderColor: selected ? "primary.main" : "divider",
                  bgcolor: selected ? "primary.main" : "transparent",
                  color: selected ? "primary.contrastText" : "text.primary",
                  "&:hover": {
                    borderColor: "primary.main",
                    color: selected ? undefined : "primary.main",
                  },
                }}
              >
                {selected ? <CheckIcon fontSize="small" /> : <AddIcon fontSize="small" />}
              </ButtonBase>
            </span>
          </Tooltip>
        </Box>
      </Box>
    </Box>
  );
}
