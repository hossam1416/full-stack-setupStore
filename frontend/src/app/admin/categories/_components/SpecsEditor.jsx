"use client";

import { Box, Button, IconButton, MenuItem, TextField, Tooltip } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import { HAIRLINE } from "@/theme/patterns";

const TYPES = [
  { value: "text", label: "Text" },
  { value: "number", label: "Number" },
  { value: "select", label: "One option" },
  { value: "multiselect", label: "Several options" },
];

const COMPARE = [
  { value: "none", label: "No winner" },
  { value: "higher", label: "Higher is better" },
  { value: "lower", label: "Lower is better" },
];

// While editing, options are kept as one text ("AM4, AM5") so typing a comma doesn't
// jump around. toSpecs() turns them back into a list before saving.
export const EMPTY_SPEC = { name: "", type: "text", unit: "", options: "", compare: "none" };

// Category specification (from the API) -> editable row
export const toRow = (spec) => ({
  ...EMPTY_SPEC,
  ...spec,
  options: (spec.options ?? []).join(", "),
});

// Editable rows -> what the API expects. Unit and compare only mean something for numbers.
export const toSpecs = (rows) =>
  rows
    .filter((row) => row.name.trim())
    .map((row) => ({
      name: row.name.trim(),
      type: row.type,
      unit: row.type === "number" ? row.unit.trim() : "",
      compare: row.type === "number" ? row.compare : "none",
      options: ["select", "multiselect"].includes(row.type)
        ? row.options
            .split(",")
            .map((o) => o.trim())
            .filter(Boolean)
        : [],
    }));

// One row per specification:
//   [Name] [Type]  then  [Unit] [Compare]  for numbers,  or  [Options]  for option types.
export default function SpecsEditor({ rows, onChange }) {
  const update = (i, changes) =>
    onChange(rows.map((row, j) => (j === i ? { ...row, ...changes } : row)));
  const remove = (i) => onChange(rows.filter((_, j) => j !== i));

  return (
    <Box>
      {rows.map((row, i) => (
        <Box
          key={i}
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr 1fr auto", md: "1.2fr 1fr 2fr auto" },
            alignItems: "start",
            gap: 1.5,
            py: 1.5,
            borderTop: HAIRLINE,
          }}
        >
          <TextField
            label="Name"
            size="small"
            value={row.name}
            onChange={(e) => update(i, { name: e.target.value })}
          />
          <TextField
            select
            label="Type"
            size="small"
            value={row.type}
            onChange={(e) => update(i, { type: e.target.value })}
          >
            {TYPES.map((t) => (
              <MenuItem key={t.value} value={t.value}>
                {t.label}
              </MenuItem>
            ))}
          </TextField>

          <Box
            sx={{
              gridColumn: { xs: "1 / 3", md: "auto" },
              gridRow: { xs: 2, md: "auto" },
              display: "flex",
              gap: 1.5,
            }}
          >
            {row.type === "number" && (
              <>
                <TextField
                  label="Unit"
                  size="small"
                  placeholder="GB, W, mm..."
                  value={row.unit}
                  onChange={(e) => update(i, { unit: e.target.value })}
                  sx={{ width: 110 }}
                />
                <TextField
                  select
                  label="Compare"
                  size="small"
                  value={row.compare}
                  onChange={(e) => update(i, { compare: e.target.value })}
                  sx={{ flex: 1 }}
                >
                  {COMPARE.map((c) => (
                    <MenuItem key={c.value} value={c.value}>
                      {c.label}
                    </MenuItem>
                  ))}
                </TextField>
              </>
            )}
            {(row.type === "select" || row.type === "multiselect") && (
              <TextField
                label="Options"
                size="small"
                placeholder="AM4, AM5"
                helperText="Separated by commas"
                value={row.options}
                onChange={(e) => update(i, { options: e.target.value })}
                fullWidth
              />
            )}
          </Box>

          <Tooltip title="Remove">
            <IconButton onClick={() => remove(i)} sx={{ gridColumn: { xs: 3, md: "auto" } }}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ))}

      <Button
        startIcon={<AddIcon />}
        onClick={() => onChange([...rows, EMPTY_SPEC])}
        sx={{ mt: 1 }}
      >
        Add specification
      </Button>
    </Box>
  );
}
