import { Typography } from "@mui/material";
import { FONTS } from "@/theme/theme";

// Small uppercase monospace text, like a label on a spec sheet ("/ CATALOG", "CPU", "≈ 420 W").
export default function MonoLabel({ children, color = "text.secondary", sx, ...props }) {
  return (
    <Typography
      component="span"
      sx={{
        fontFamily: FONTS.mono,
        fontSize: 12,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color,
        ...sx,
      }}
      {...props}
    >
      {children}
    </Typography>
  );
}
