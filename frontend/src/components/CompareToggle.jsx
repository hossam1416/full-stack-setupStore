"use client";

import { Button, IconButton, Tooltip } from "@mui/material";
import CompareArrowsIcon from "@mui/icons-material/CompareArrows";
import { useCompare } from "@/context/CompareContext";

// Adds / removes a product from the comparison. Blue while it's in it.
// variant "icon" (product cards) or "button" (product page).
// Renders nothing outside the store, where there is no CompareProvider.
export default function CompareToggle({ product, variant = "icon", sx }) {
  const compare = useCompare();
  if (!compare) return null;

  const active = compare.has(product._id);
  const full = compare.isFull && !active;
  const label = active ? "Remove from compare" : full ? "Compare is full (4)" : "Add to compare";

  if (variant === "button") {
    return (
      <Button
        size="small"
        startIcon={<CompareArrowsIcon />}
        onClick={() => compare.toggle(product)}
        disabled={full}
        variant={active ? "outlined" : "text"}
        aria-pressed={active}
        sx={sx}
      >
        {active ? "In compare" : "Compare"}
      </Button>
    );
  }

  return (
    <Tooltip title={label}>
      <span>
        <IconButton
          size="small"
          onClick={() => compare.toggle(product)}
          disabled={full}
          aria-label={label}
          aria-pressed={active}
          sx={{
            bgcolor: active ? "primary.main" : "background.paper",
            color: active ? "primary.contrastText" : "text.secondary",
            border: 1,
            borderColor: active ? "primary.main" : "divider",
            "&:hover": {
              bgcolor: active ? "primary.dark" : "background.paper",
              color: active ? "primary.contrastText" : "primary.main",
            },
            ...sx,
          }}
        >
          <CompareArrowsIcon fontSize="small" />
        </IconButton>
      </span>
    </Tooltip>
  );
}
