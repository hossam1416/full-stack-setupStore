// use it as it is, MUI loses the color if only the width changes
export const HAIRLINE = "1px solid var(--mui-palette-divider)";

// light color for hover
export const tint = (alpha = 0.06, color = "primary") =>
  `rgba(var(--mui-palette-${color}-mainChannel) / ${alpha})`;

export const FLOATING_SHADOW = "0 24px 40px -24px rgba(20, 12, 12, 0.35)";

// product photos have a white background, so they are not cropped
export const productPhoto = (padding = 1) => ({
  display: "block",
  width: "100%",
  height: "100%",
  objectFit: "contain",
  bgcolor: "#fff",
  p: padding,
  boxSizing: "border-box",
});

// uploaded images have a full URL
export const isProductPhoto = (src) => /^https?:\/\//.test(src ?? "");
export const tilePhotoStyle = (src) =>
  isProductPhoto(src) && !src.includes("/c_fill")
    ? { objectFit: "contain", backgroundColor: "#fff", padding: "6%", boxSizing: "border-box" }
    : { objectFit: "cover" };

// dark layer on the photos so the text is clear
export const PHOTO_SCRIM =
  "linear-gradient(90deg, rgba(12, 9, 9, 0.92) 0%, rgba(12, 9, 9, 0.7) 45%, rgba(12, 9, 9, 0.2) 100%)";
export const PHOTO_HOVER = "rgba(255, 255, 255, 0.08)";
export const PHOTO_OUTLINE = "rgba(255, 255, 255, 0.5)";
