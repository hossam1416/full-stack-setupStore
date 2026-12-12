import { Box, Typography } from "@mui/material";
import SectionHeading from "@/components/SectionHeading";
import MonoLabel from "@/components/MonoLabel";
import { FONTS } from "@/theme/theme";
import { HAIRLINE } from "@/theme/patterns";

// Internal number the PC builder ranks parts with; not shown to shoppers.
const HIDDEN_SPECS = ["Performance Score", "Gaming Score"];

// The product's specs in the order its category defines them, with units.
// Specs the product hasn't filled in are skipped.
export default function SpecsTable({ product }) {
  const rows = (product.category?.specifications ?? [])
    .filter((spec) => !HIDDEN_SPECS.includes(spec.name))
    .map((spec) => ({ ...spec, value: formatValue(product.specs?.[spec.name], spec.unit) }))
    .filter((row) => row.value);

  if (rows.length === 0) return null;

  return (
    <Box component="section">
      <SectionHeading size="small" label="Specifications" title="Specs" />
      <Box
        sx={{
          border: 1,
          borderColor: "divider",
          borderRadius: 1,
          bgcolor: "background.paper",
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
          // rows in two columns on desktop; each row has a line on top
          "& > *": { borderTop: 1, borderColor: "divider", mt: "-1px" },
          overflow: "hidden",
        }}
      >
        {rows.map((row) => (
          <Box
            key={row.name}
            sx={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 2,
              px: 2.5,
              py: 1.5,
              borderLeft: { md: HAIRLINE },
              ml: { md: "-1px" },
            }}
          >
            <MonoLabel>{row.name}</MonoLabel>
            <Typography sx={{ fontFamily: FONTS.mono, fontSize: 14 }}>{row.value}</Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

// 16 + "GB" -> "16 GB", ["AM4", "AM5"] -> "AM4, AM5", empty -> ""
function formatValue(value, unit) {
  if (value === undefined || value === null || value === "") return "";
  const text = Array.isArray(value) ? value.join(", ") : String(value);
  return unit && !Array.isArray(value) ? `${text} ${unit}` : text;
}
