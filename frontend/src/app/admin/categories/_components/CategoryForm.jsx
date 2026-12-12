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
import { categoryService } from "@/services/categoryService";
import MonoLabel from "@/components/MonoLabel";
import { BUILDER_SLOTS } from "@/utils/builderSlots";
import ImageUpload from "../../_components/ImageUpload";
import SpecsEditor, { toRow, toSpecs } from "./SpecsEditor";

// Add / edit a category in a dialog. `category` = the one to edit, or null to add one.
// sections: to pick from. categories: the others, to know which builder slots are taken.
// The parent mounts it only while open, so the fields start fresh every time.
export default function CategoryForm({ category, sections, categories, onSaved, onClose }) {
  const [values, setValues] = useState({
    name: category?.name ?? "",
    description: category?.description ?? "",
    image: category?.image ?? "",
    section: category?.section?._id ?? sections[0]?._id ?? "",
    builderSlot: category?.builderSlot ?? "",
  });
  const [specRows, setSpecRows] = useState((category?.specifications ?? []).map(toRow));
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const field = (name) => ({
    value: values[name],
    onChange: (e) => setValues({ ...values, [name]: e.target.value }),
  });

  // Only one category per slot: the slot of another category can't be picked
  const takenBy = (slot) =>
    categories.find((c) => c.builderSlot === slot && c._id !== category?._id);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const data = {
        ...values,
        builderSlot: values.builderSlot || null, // "" = not linked
        specifications: toSpecs(specRows),
      };
      if (category) await categoryService.update(category._id, data);
      else await categoryService.create(data);
      onSaved();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md">
      <Box component="form" onSubmit={save}>
        <DialogTitle>{category ? `Edit ${category.name}` : "New category"}</DialogTitle>

        <DialogContent sx={{ display: "grid", gap: 2, pt: "8px !important" }}>
          {error && <Alert severity="error">{error}</Alert>}

          <Box sx={{ display: "grid", gridTemplateColumns: { sm: "1fr 1fr" }, gap: 2 }}>
            <TextField label="Name" required autoFocus {...field("name")} />
            <TextField select label="Section" required {...field("section")}>
              {sections.map((s) => (
                <MenuItem key={s._id} value={s._id}>
                  {s.name}
                </MenuItem>
              ))}
            </TextField>
          </Box>

          <TextField label="Description" multiline minRows={2} {...field("description")} />

          <ImageUpload
            hint="Shown on the category tile of the dashboard. No photo = an icon"
            value={values.image}
            onChange={(image) => setValues((v) => ({ ...v, image }))}
            onBusy={setUploading}
          />

          <TextField
            select
            label="PC builder slot"
            helperText="Link it if these products are PC parts the builder should use"
            {...field("builderSlot")}
          >
            <MenuItem value="">Not used by the builder</MenuItem>
            {BUILDER_SLOTS.map((slot) => {
              const other = takenBy(slot.key);
              return (
                <MenuItem key={slot.key} value={slot.key} disabled={Boolean(other)}>
                  {slot.label}
                  {other && ` (used by ${other.name})`}
                </MenuItem>
              );
            })}
          </TextField>

          <Box sx={{ mt: 1 }}>
            <MonoLabel color="primary.main">/ Specifications</MonoLabel>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 1 }}>
              The fields every product of this category fills in. They become the shop filters and
              the rows of the compare page.
              {values.builderSlot &&
                " The specs the builder needs are added automatically when you save."}
            </Typography>
            <SpecsEditor rows={specRows} onChange={setSpecRows} />
          </Box>
        </DialogContent>

        <DialogActions>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          {/* can't save while the photo is still uploading: it would be missing */}
          <Button type="submit" variant="contained" loading={saving} disabled={uploading}>
            {category ? "Save" : "Add category"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
