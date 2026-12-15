"use client";

import { Box, MenuItem, TextField } from "@mui/material";

// the input depends on the type of the spec
export default function SpecFields({ specifications, values, onChange }) {
  const set = (name, value) => onChange({ ...values, [name]: value });

  return (
    <Box sx={{ display: "grid", gridTemplateColumns: { sm: "1fr 1fr" }, gap: 2 }}>
      {specifications.map((spec) => {
        const label = spec.unit ? `${spec.name} (${spec.unit})` : spec.name;

        if (spec.type === "select" || spec.type === "multiselect") {
          const multiple = spec.type === "multiselect";
          return (
            <TextField
              key={spec.name}
              select
              label={label}
              value={values[spec.name] ?? (multiple ? [] : "")}
              onChange={(e) => set(spec.name, e.target.value)}
              slotProps={{ select: { multiple } }}
            >
              {!multiple && <MenuItem value="">—</MenuItem>}
              {spec.options.map((option) => (
                <MenuItem key={option} value={option}>
                  {option}
                </MenuItem>
              ))}
            </TextField>
          );
        }

        return (
          <TextField
            key={spec.name}
            label={label}
            type={spec.type === "number" ? "number" : "text"}
            value={values[spec.name] ?? ""}
            onChange={(e) => set(spec.name, e.target.value)}
          />
        );
      })}
    </Box>
  );
}

// numbers are text in the inputs, so we convert them here
export function toSpecValues(specifications, values) {
  const specs = {};
  for (const spec of specifications) {
    const value = values[spec.name];
    if (value === undefined || value === "" || (Array.isArray(value) && value.length === 0)) {
      continue;
    }
    specs[spec.name] = spec.type === "number" ? Number(value) : value;
  }
  return specs;
}
