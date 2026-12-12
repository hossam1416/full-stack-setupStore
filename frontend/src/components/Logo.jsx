import Link from "next/link";
import Image from "next/image";
import { Box } from "@mui/material";

// Logo files in /public/brand (made from the original logo, transparent background), in the
// theme's red: each one has a lighter "-dark" copy for dark mode. (Renamed from logo-*.png when
// they turned red, so browsers that cached the old blue files load the new ones.)
const FILES = {
  mark: { src: "mark", width: 304, height: 349 }, // icon only
  wordmark: { src: "wordmark", width: 708, height: 109 }, // "setup-store" text
  full: { src: "full", width: 708, height: 459 }, // icon above the text
};

// Shows the light file normally and the dark file in dark mode (pure CSS, no flash).
function ThemedImage({ file, height, priority }) {
  const { src, width: w, height: h } = FILES[file];
  const width = Math.round((w / h) * height);
  const common = { width, height, priority, style: { display: "block" } };

  return (
    <>
      <Box
        sx={(theme) => ({ display: "block", ...theme.applyStyles("dark", { display: "none" }) })}
      >
        <Image src={`/brand/${src}.png`} alt="" {...common} />
      </Box>
      <Box
        sx={(theme) => ({ display: "none", ...theme.applyStyles("dark", { display: "block" }) })}
      >
        <Image src={`/brand/${src}-dark.png`} alt="" {...common} />
      </Box>
    </>
  );
}

// variant: "horizontal" (icon + text in a row, for bars), "full" (stacked), "mark" (icon only)
export default function Logo({
  href = "/",
  variant = "horizontal",
  height = 36,
  priority = false,
}) {
  return (
    <Box
      component={Link}
      href={href}
      aria-label="setup-store home"
      sx={{ display: "inline-flex", alignItems: "center", gap: 1.25, textDecoration: "none" }}
    >
      {variant === "horizontal" ? (
        <>
          <ThemedImage file="mark" height={height} priority={priority} />
          <ThemedImage file="wordmark" height={Math.round(height * 0.5)} priority={priority} />
        </>
      ) : (
        <ThemedImage file={variant} height={height} priority={priority} />
      )}
    </Box>
  );
}
