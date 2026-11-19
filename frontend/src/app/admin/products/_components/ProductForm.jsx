"use client";

import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { productService } from "@/services/productService";
import MonoLabel from "@/components/MonoLabel";
import SpecFields, { toSpecValues } from "./SpecFields";
import ImagesField from "./ImagesField";

// Add / edit a product in a dialog. `product` = the one to edit, or null to add one.
// categories: every category, each with its `specifications`.
// The parent mounts it only while open, so the fields start fresh every time.
export default function ProductForm({ product, categories, onSaved, onClose }) {
  const [values, setValues] = useState({
    name: product?.name ?? "",
    brand: product?.brand ?? "",
    category: product?.category?._id ?? categories[0]?._id ?? "",
    price: product?.price ?? "",
    stock: product?.stock ?? 0,
    description: product?.description ?? "",
  });
  const [images, setImages] = useState(product?.images ?? []);
  const [uploading, setUploading] = useState(false);
  const [specs, setSpecs] = useState(product?.specs ?? {});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const category = categories.find((c) => c._id === values.category);
  const specifications = category?.specifications ?? [];

  const field = (name) => ({
    value: values[name],
    onChange: (e) => setValues({ ...values, [name]: e.target.value }),
  });

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const data = {
        ...values,
        price: Number(values.price),
        stock: Number(values.stock),
        images,
        specs: toSpecValues(specifications, specs),
      };
      if (product) await productService.update(product._id, data);
      else await productService.create(data);
      onSaved();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md">
      <Box component="form" onSubmit={save}>
        <DialogTitle>{product ? `Edit ${product.name}` : "New product"}</DialogTitle>

        <DialogContent sx={{ display: "grid", gap: 2, pt: "8px !important" }}>
          {error && <Alert severity="error">{error}</Alert>}

          <Box sx={{ display: "grid", gridTemplateColumns: { sm: "2fr 1fr" }, gap: 2 }}>
            <TextField label="Name" required autoFocus {...field("name")} />
            <TextField label="Brand" {...field("brand")} />
          </Box>

          <Box sx={{ display: "grid", gridTemplateColumns: { sm: "2fr 1fr 1fr" }, gap: 2 }}>
            <TextField select label="Category" required {...field("category")}>
              {categories.map((c) => (
                <MenuItem key={c._id} value={c._id}>
                  {c.name}
                  {c.section && ` · ${c.section.name}`}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Price (JOD)"
              type="number"
              required
              slotProps={{ htmlInput: { min: 0, step: "0.01" } }}
              {...field("price")}
            />
            <TextField
              label="Stock"
              type="number"
              required
              slotProps={{ htmlInput: { min: 0, step: 1 } }}
              {...field("stock")}
            />
          </Box>

          <TextField label="Description" required multiline minRows={3} {...field("description")} />

          <ImagesField images={images} onChange={setImages} onBusy={setUploading} />

          <Box sx={{ mt: 1 }}>
            <MonoLabel color="primary.main">/ Specifications of {category?.name}</MonoLabel>
            {specifications.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                This category has no specifications.
              </Typography>
            ) : (
              <Box sx={{ mt: 1.5 }}>
                <SpecFields specifications={specifications} values={specs} onChange={setSpecs} />
              </Box>
            )}
          </Box>
        </DialogContent>

        <DialogActions>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          {/* can't save while a photo is still uploading: it would be missing */}
          <Button type="submit" variant="contained" loading={saving} disabled={uploading}>
            {product ? "Save" : "Add product"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
