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
  TextField,
} from "@mui/material";
import { sectionService } from "@/services/sectionService";
import ImageUpload from "../../_components/ImageUpload";

const EMPTY = { name: "", description: "", image: "", order: 0 };

// Add / edit a section in a dialog. `section` = the one to edit, or null to add a new one.
// The parent mounts it only while open, so the fields start fresh every time.
export default function SectionForm({ section, onSaved, onClose }) {
  const [values, setValues] = useState(
    section
      ? {
          name: section.name,
          description: section.description,
          image: section.image,
          order: section.order,
        }
      : EMPTY,
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const field = (name) => ({
    value: values[name],
    onChange: (e) => setValues({ ...values, [name]: e.target.value }),
  });

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const data = { ...values, order: Number(values.order) || 0 };
      if (section) await sectionService.update(section._id, data);
      else await sectionService.create(data);
      onSaved();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <Box component="form" onSubmit={save}>
        <DialogTitle>{section ? `Edit ${section.name}` : "New section"}</DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 2, pt: "8px !important" }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Name" required autoFocus {...field("name")} />
          <TextField label="Description" multiline minRows={2} {...field("description")} />
          <ImageUpload
            hint="Shown on the section card of the shop"
            value={values.image}
            onChange={(image) => setValues((v) => ({ ...v, image }))}
            onBusy={setUploading}
          />
          <TextField
            label="Order"
            type="number"
            helperText="Lower numbers show first in the shop"
            {...field("order")}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          {/* can't save while the photo is still uploading: it would be missing */}
          <Button type="submit" variant="contained" loading={saving} disabled={uploading}>
            {section ? "Save" : "Add section"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
