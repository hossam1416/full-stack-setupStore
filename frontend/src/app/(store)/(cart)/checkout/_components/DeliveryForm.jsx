"use client";

import { Box, MenuItem, TextField, Typography } from "@mui/material";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import MonoLabel from "@/components/MonoLabel";
import { tint } from "@/theme/patterns";

// The governorates of Jordan, for the city list.
const CITIES = [
  "Amman",
  "Zarqa",
  "Irbid",
  "Aqaba",
  "Balqa (Salt)",
  "Madaba",
  "Jerash",
  "Ajloun",
  "Karak",
  "Mafraq",
  "Tafilah",
  "Ma'an",
];

export const EMPTY_DETAILS = { fullName: "", phone: "", city: "Amman", address: "", notes: "" };

// Returns { field: message } for every invalid field (empty object = all good).
export function validateDetails(details) {
  const errors = {};
  if (!details.fullName.trim())
    errors.fullName = "Enter the name of the person receiving the order";
  // Jordanian mobile: 07 then 7, 8 or 9, then 7 digits (spaces and dashes allowed)
  if (!/^07[789]\d{7}$/.test(details.phone.replace(/[\s-]/g, ""))) {
    errors.phone = "Enter a mobile number like 079 123 4567";
  }
  if (!details.address.trim()) errors.address = "Enter the area, street and building";
  return errors;
}

// The one text the API stores for the order:
// "Hossam · 0791234567 · Abdoun, Street 5, Building 12, Amman · Notes: call first"
export function toShippingAddress({ fullName, phone, city, address, notes }) {
  return [
    fullName.trim(),
    phone.replace(/[\s-]/g, ""),
    `${address.trim()}, ${city}`,
    notes.trim() && `Notes: ${notes.trim()}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

// Delivery details + the payment method.
export default function DeliveryForm({ details, errors, onChange }) {
  const field = (name) => ({
    value: details[name],
    onChange: (e) => onChange({ ...details, [name]: e.target.value }),
    error: Boolean(errors[name]),
    helperText: errors[name],
  });

  return (
    <Box sx={{ display: "grid", gap: 4 }}>
      <Section title="Delivery details">
        <Box sx={{ display: "grid", gridTemplateColumns: { sm: "1fr 1fr" }, gap: 2 }}>
          <TextField label="Full name" autoComplete="name" required {...field("fullName")} />
          <TextField
            label="Mobile number"
            autoComplete="tel"
            placeholder="079 123 4567"
            required
            {...field("phone")}
          />
          <TextField select label="City" {...field("city")}>
            {CITIES.map((city) => (
              <MenuItem key={city} value={city}>
                {city}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Area, street and building"
            autoComplete="street-address"
            required
            {...field("address")}
          />
          <TextField
            label="Notes for the driver (optional)"
            multiline
            minRows={2}
            sx={{ gridColumn: { sm: "1 / -1" } }}
            {...field("notes")}
          />
        </Box>
      </Section>

      <Section title="Payment">
        {/* The only method the store supports for now */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 2,
            p: 2,
            border: 1,
            borderColor: "primary.main",
            borderRadius: 1,
            bgcolor: tint(),
          }}
        >
          <PaymentsOutlinedIcon color="primary" />
          <Box>
            <Typography fontWeight={600}>Cash on delivery</Typography>
            <Typography variant="body2" color="text.secondary">
              Pay in cash when your order arrives.
            </Typography>
          </Box>
        </Box>
      </Section>
    </Box>
  );
}

function Section({ title, children }) {
  return (
    <Box component="section">
      <Typography variant="h5" sx={{ mb: 2 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}
