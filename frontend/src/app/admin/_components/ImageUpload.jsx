"use client";

import { useState } from "react";
import { Alert, Box, Button, IconButton, Tooltip } from "@mui/material";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import CloseIcon from "@mui/icons-material/Close";
import { uploadService } from "@/services/uploadService";
import MonoLabel from "@/components/MonoLabel";

// One photo (a section or a category): a preview, an Upload / Replace button and ✕ to remove it.
// The photo is uploaded to Cloudinary right away; `value` is its URL ("" = no photo).
// onBusy(true/false) tells the form an upload is running (so it can't be saved half way).
// Product photos (several per product) use products/_components/ImagesField instead.
export default function ImageUpload({ label = "Photo", hint, value, onChange, onBusy }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(e) {
    const file = e.target.files[0];
    e.target.value = ""; // so picking the same file again still triggers onChange
    if (!file) return;

    setError("");
    setUploading(true);
    onBusy(true);
    try {
      const { url } = await uploadService.image(file);
      onChange(url);
    } catch (err) {
      setError(`${file.name}: ${err.message}`);
    } finally {
      setUploading(false);
      onBusy(false);
    }
  }

  return (
    <Box>
      <MonoLabel color="primary.main">/ {label}</MonoLabel>
      {error && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ display: "flex", alignItems: "center", gap: 2, mt: 1.5 }}>
        {value && (
          <Box sx={{ position: "relative", flexShrink: 0 }}>
            <Box
              component="img"
              src={value}
              alt=""
              sx={{
                display: "block",
                width: 160,
                height: 100,
                objectFit: "cover",
                border: 1,
                borderColor: "divider",
                borderRadius: 1,
              }}
            />
            <Tooltip title="Remove photo">
              <IconButton
                size="small"
                onClick={() => onChange("")}
                aria-label="Remove photo"
                sx={{
                  position: "absolute",
                  top: 4,
                  right: 4,
                  bgcolor: "background.paper",
                  "&:hover": { bgcolor: "background.paper" },
                }}
              >
                <CloseIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
          </Box>
        )}

        <Box>
          <Button
            component="label"
            variant="outlined"
            startIcon={<CloudUploadOutlinedIcon />}
            loading={uploading}
            loadingPosition="start"
          >
            {uploading ? "Uploading..." : value ? "Replace photo" : "Upload photo"}
            <input type="file" accept="image/*" hidden onChange={upload} />
          </Button>
          <MonoLabel sx={{ display: "block", mt: 0.5, textTransform: "none" }}>
            {hint ?? "JPG, PNG or WebP, 5 MB at most."}
          </MonoLabel>
        </Box>
      </Box>
    </Box>
  );
}
