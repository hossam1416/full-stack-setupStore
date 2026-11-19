// Style values used in many components. Change them here, not in each file.
// All of them use the theme's CSS variables, so they follow light / dark mode.

// Thin borders between rows, cells and panels.
// Use this full value (not `border: 1` + `borderColor`) when the border changes
// per screen size, otherwise the color resets to black.
export const HAIRLINE = "1px solid var(--mui-palette-divider)";

// A see-through version of a theme color, for hover and "selected" backgrounds:
//   tint()                  -> light blue (hover)
//   tint(0.08, "success")   -> light green
export const tint = (alpha = 0.06, color = "primary") =>
  `rgba(var(--mui-palette-${color}-mainChannel) / ${alpha})`;

// Shadow under floating panels (search results, the shop menu, the hero spec sheet).
export const FLOATING_SHADOW = "0 24px 40px -24px rgba(11, 18, 32, 0.35)";

// Thin blueprint-style grid lines, as an sx background:
//   <Box sx={{ ...gridPattern() }} />
export const gridPattern = (size = 40) => ({
  backgroundImage: `
    linear-gradient(to right, var(--mui-palette-divider) 1px, transparent 1px),
    linear-gradient(to bottom, var(--mui-palette-divider) 1px, transparent 1px)`,
  backgroundSize: `${size}px ${size}px`,
});

// Over photos (the dashboard slideshow). Photos are dark in both color modes,
// so these stay the same in light and dark mode.
// Dark on the left where the text is, fading out so the photo shows on the right
export const PHOTO_SCRIM =
  "linear-gradient(90deg, rgba(7, 11, 20, 0.92) 0%, rgba(7, 11, 20, 0.7) 45%, rgba(7, 11, 20, 0.2) 100%)";
export const PHOTO_HOVER = "rgba(255, 255, 255, 0.08)";
export const PHOTO_OUTLINE = "rgba(255, 255, 255, 0.5)"; // outlined buttons, inactive dots
