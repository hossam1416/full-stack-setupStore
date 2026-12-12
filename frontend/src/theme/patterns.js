// Style values used in many components. Change them here, not in each file.
// All of them use the theme's CSS variables, so they follow light / dark mode.

// Thin borders between rows, cells and panels.
// Use this full value (not `border: 1` + `borderColor`) when the border changes
// per screen size, otherwise the color resets to black.
export const HAIRLINE = "1px solid var(--mui-palette-divider)";

// A see-through version of a theme color, for hover and "selected" backgrounds:
//   tint()                  -> light red (hover)
//   tint(0.08, "success")   -> light green
export const tint = (alpha = 0.06, color = "primary") =>
  `rgba(var(--mui-palette-${color}-mainChannel) / ${alpha})`;

// Shadow under floating panels (search results, the shop menu, the hero spec sheet).
export const FLOATING_SHADOW = "0 24px 40px -24px rgba(20, 12, 12, 0.35)";

// A product photo inside its frame. Store photos are shot on white, so the whole product is
// shown (contain, never cropped) on white, in light and dark mode alike.
//   <Box component="img" src={url} sx={productPhoto(1.5)} />   (padding in theme units)
export const productPhoto = (padding = 1) => ({
  display: "block",
  width: "100%",
  height: "100%",
  objectFit: "contain",
  bgcolor: "#fff",
  p: padding,
  boxSizing: "border-box",
});

// Uploaded images (Cloudinary URLs) are product photos on white; images from public/ are
// setup photos. A tile crops a setup photo to fill it, but shows a product photo whole.
// An uploaded setup photo has "c_fill" in its URL (Cloudinary crops it to the tile's shape):
//   .../upload/c_fill,g_auto,ar_16:9,w_900,f_auto,q_auto/...
export const isProductPhoto = (src) => /^https?:\/\//.test(src ?? "");
export const tilePhotoStyle = (src) =>
  isProductPhoto(src) && !src.includes("/c_fill")
    ? { objectFit: "contain", backgroundColor: "#fff", padding: "6%", boxSizing: "border-box" }
    : { objectFit: "cover" };

// Over photos (the dashboard slideshow). Photos are dark in both color modes,
// so these stay the same in light and dark mode.
// Dark on the left where the text is, fading out so the photo shows on the right
export const PHOTO_SCRIM =
  "linear-gradient(90deg, rgba(12, 9, 9, 0.92) 0%, rgba(12, 9, 9, 0.7) 45%, rgba(12, 9, 9, 0.2) 100%)";
export const PHOTO_HOVER = "rgba(255, 255, 255, 0.08)";
export const PHOTO_OUTLINE = "rgba(255, 255, 255, 0.5)"; // outlined buttons, inactive dots
