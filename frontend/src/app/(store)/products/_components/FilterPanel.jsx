"use client";

import { useState } from "react";
import {
  Badge,
  Box,
  Button,
  ButtonBase,
  Checkbox,
  Drawer,
  FormControlLabel,
  Skeleton,
  Slider,
  Switch,
  Typography,
} from "@mui/material";
import TuneIcon from "@mui/icons-material/Tune";
import MonoLabel from "@/components/MonoLabel";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { readList, toggleInList } from "./useShopParams";

const VISIBLE_OPTIONS = 6; // longer lists get a "Show all" button

// Internal number the PC builder ranks parts with; not something shoppers filter by.
const HIDDEN_SPECS = ["Performance Score", "Gaming Score"];

// The filter sidebar. Everything it offers comes from /products/filters, so a new
// category or spec added by the admin gets its filters automatically.
// `filters` is null in "all products" / search mode: only the stock switch is shown then.
export default function FilterPanel({ filters, loading, params, update }) {
  if (loading && !filters) {
    return <Skeleton variant="rounded" height={420} />;
  }

  const specs = (filters?.specs ?? []).filter((s) => !HIDDEN_SPECS.includes(s.name));

  return (
    <Box sx={{ "& > * + *": { borderTop: 1, borderColor: "divider" } }}>
      {filters && filters.price.max > filters.price.min && (
        <Group title="Price">
          <RangeFilter
            min={filters.price.min}
            max={filters.price.max}
            minKey="minPrice"
            maxKey="maxPrice"
            format={formatPrice}
            params={params}
            update={update}
          />
        </Group>
      )}

      <Group title="Availability">
        <FormControlLabel
          control={
            <Switch
              size="small"
              checked={params.inStock === "true"}
              onChange={(e) => update({ inStock: e.target.checked ? "true" : null })}
            />
          }
          label="In stock only"
          sx={{ ml: 0, gap: 1 }}
        />
      </Group>

      {filters?.brands.length > 1 && (
        <Group title="Brand">
          <CheckList options={filters.brands} paramKey="brand" params={params} update={update} />
        </Group>
      )}

      {specs.map((spec) => (
        <Group key={spec.name} title={spec.unit ? `${spec.name} (${spec.unit})` : spec.name}>
          {spec.type === "number" ? (
            <RangeFilter
              min={spec.min}
              max={spec.max}
              minKey={`specs.${spec.name}.min`}
              maxKey={`specs.${spec.name}.max`}
              format={(v) => `${v}${spec.unit ? ` ${spec.unit}` : ""}`}
              params={params}
              update={update}
            />
          ) : (
            <CheckList
              options={spec.values}
              paramKey={`specs.${spec.name}`}
              params={params}
              update={update}
            />
          )}
        </Group>
      ))}
    </Box>
  );
}

// Phones: a "Filters" button (with the number of active filters) that opens the panel
// from the bottom of the screen.
export function MobileFilters({ activeCount, ...panelProps }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="outlined"
        startIcon={
          <Badge color="primary" badgeContent={activeCount}>
            <TuneIcon />
          </Badge>
        }
        onClick={() => setOpen(true)}
      >
        Filters
      </Button>
      <Drawer
        anchor="bottom"
        open={open}
        onClose={() => setOpen(false)}
        slotProps={{ paper: { sx: { maxHeight: "85vh", borderRadius: "8px 8px 0 0" } } }}
      >
        <Box sx={{ p: 2, overflowY: "auto" }}>
          <FilterPanel {...panelProps} />
        </Box>
        <Box sx={{ p: 2, borderTop: 1, borderColor: "divider" }}>
          <Button fullWidth variant="contained" onClick={() => setOpen(false)}>
            Show results
          </Button>
        </Box>
      </Drawer>
    </>
  );
}

function Group({ title, children }) {
  return (
    <Box sx={{ py: 2.5 }}>
      <MonoLabel color="primary.main" sx={{ display: "block", mb: 1.5 }}>
        / {title}
      </MonoLabel>
      {children}
    </Box>
  );
}

// Checkboxes with the number of products next to each value: "AMD (5)".
function CheckList({ options, paramKey, params, update }) {
  const [showAll, setShowAll] = useState(false);
  const selected = readList(params[paramKey]);
  const visible = showAll ? options : options.slice(0, VISIBLE_OPTIONS);

  return (
    <Box>
      {visible.map(({ value, count }) => (
        <FormControlLabel
          key={value}
          control={
            <Checkbox
              size="small"
              checked={selected.includes(String(value))}
              onChange={() => update({ [paramKey]: toggleInList(params[paramKey], String(value)) })}
              sx={{ py: 0.5 }}
            />
          }
          label={
            <Box sx={{ display: "flex", gap: 1, alignItems: "baseline" }}>
              <Typography variant="body2">{value}</Typography>
              <MonoLabel sx={{ fontSize: 11 }}>{count}</MonoLabel>
            </Box>
          }
          sx={{ display: "flex", mr: 0 }}
        />
      ))}
      {options.length > VISIBLE_OPTIONS && (
        <ButtonBase
          onClick={() => setShowAll((v) => !v)}
          sx={{ mt: 0.5, color: "primary.main", fontSize: 14, fontWeight: 600 }}
        >
          {showAll ? "Show less" : `Show all (${options.length})`}
        </ButtonBase>
      )}
    </Box>
  );
}

// A two-handle slider. It moves freely while dragging and only changes the URL
// (and reloads the products) when the handle is released.
function RangeFilter(props) {
  const { params, minKey, maxKey, min, max } = props;
  // Remount when the URL or the bounds change, so the slider starts from the new values
  const key = [min, max, params[minKey], params[maxKey]].join("|");
  return <RangeSlider key={key} {...props} />;
}

function RangeSlider({ min, max, minKey, maxKey, format, params, update }) {
  const from = params[minKey] ? Number(params[minKey]) : min;
  const to = params[maxKey] ? Number(params[maxKey]) : max;
  const [value, setValue] = useState([from, to]);
  const step = max - min <= 20 ? (Number.isInteger(min) && Number.isInteger(max) ? 1 : 0.1) : 1;

  return (
    <Box sx={{ px: 1 }}>
      <Slider
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(_, v) => setValue(v)}
        // the full range means "no filter", so it isn't put in the URL
        onChangeCommitted={(_, [low, high]) =>
          update({ [minKey]: low > min ? low : null, [maxKey]: high < max ? high : null })
        }
        size="small"
        disableSwap
      />
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          fontFamily: FONTS.mono,
          fontSize: 13,
          color: "text.secondary",
          mx: -1,
        }}
      >
        <span>{format(value[0])}</span>
        <span>{format(value[1])}</span>
      </Box>
    </Box>
  );
}
