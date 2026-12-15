"use client";

import { useState } from "react";
import { Alert, Box, Button, ButtonBase, IconButton, Tooltip } from "@mui/material";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import CloseIcon from "@mui/icons-material/Close";
import { uploadService } from "@/services/uploadService";
import MonoLabel from "@/components/MonoLabel";
import { productPhoto } from "@/theme/patterns";

// the first image is the main one
export default function ImagesField({ images, onChange, onBusy }) {
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState("");

  async function upload(e) {
    const files = [...e.target.files];
    e.target.value = ""; // so the same file can be chosen again
    if (files.length === 0) return;

    setError("");
    setUploading(files.length);
    onBusy(true);

    // one by one, so each photo shows when it's ready
    let current = images;
    for (const file of files) {
      try {
        const { url } = await uploadService.image(file);
        current = [...current, url];
        onChange(current);
      } catch (err) {
        setError(`${file.name}: ${err.message}`);
      }
      setUploading((n) => n - 1);
    }
    onBusy(false);
  }

  const remove = (url) => onChange(images.filter((u) => u !== url));
  const makeMain = (url) => onChange([url, ...images.filter((u) => u !== url)]);

  return (
    <Box>
      <MonoLabel color="primary.main">/ Photos</MonoLabel>
      {error && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, mt: 1.5 }}>
        {images.map((url, i) => (
          <Box key={url} sx={{ position: "relative", width: 96 }}>
            <Tooltip title={i === 0 ? "Main photo" : "Click to make it the main photo"}>
              <ButtonBase
                onClick={() => makeMain(url)}
                sx={{
                  width: 96,
                  height: 96,
                  border: i === 0 ? 2 : 1,
                  borderColor: i === 0 ? "primary.main" : "divider",
                  borderRadius: 1,
                  overflow: "hidden",
                }}
              >
                <Box component="img" src={url} alt="" sx={productPhoto(0.5)} />
              </ButtonBase>
            </Tooltip>
            {i === 0 && (
              <MonoLabel color="primary.main" sx={{ display: "block", fontSize: 10, mt: 0.5 }}>
                main
              </MonoLabel>
            )}
            <IconButton
              size="small"
              onClick={() => remove(url)}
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
          </Box>
        ))}
      </Box>

      <Button
        component="label"
        variant="outlined"
        startIcon={<CloudUploadOutlinedIcon />}
        loading={uploading > 0}
        loadingPosition="start"
        sx={{ mt: 1.5 }}
      >
        {uploading > 0 ? `Uploading ${uploading}...` : "Upload photos"}
        <input type="file" accept="image/*" multiple hidden onChange={upload} />
      </Button>
      <MonoLabel sx={{ display: "block", mt: 0.5, textTransform: "none" }}>
        JPG, PNG or WebP, 5 MB each at most.
      </MonoLabel>
    </Box>
  );
}
