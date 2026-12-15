import { Box, Typography } from "@mui/material";
import MonoLabel from "./MonoLabel";

export default function SectionHeading({
  label,
  title,
  subtitle,
  size = "large",
  action,
  centered = false,
}) {
  const small = size === "small";
  const titleSize = small ? { xs: 24, md: 28 } : { xs: 30, md: 42 };

  if (centered) {
    return (
      <Box sx={{ mb: small ? 3 : { xs: 4, md: 6 }, textAlign: "center" }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr auto 1fr" },
            alignItems: "center",
            justifyItems: { xs: "center", sm: "stretch" },
            rowGap: 1.5,
          }}
        >
          <Box component="span" sx={{ display: { xs: "none", sm: "block" } }} />
          <TitleBox title={title} fontSize={titleSize} />
          {action && <Box sx={{ justifySelf: { xs: "center", sm: "end" } }}>{action}</Box>}
        </Box>
        {subtitle && (
          <Typography
            color="text.secondary"
            sx={{ mt: 1.5, fontSize: 15, maxWidth: 620, mx: "auto" }}
          >
            {subtitle}
          </Typography>
        )}
      </Box>
    );
  }

  return (
    <Box sx={{ mb: small ? 3 : { xs: 4, md: 6 } }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: small ? 1 : 2 }}>
        <MonoLabel color="primary.main">/ {label}</MonoLabel>
        <Box sx={{ flex: 1, height: "1px", bgcolor: "divider" }} />
        {action}
      </Box>
      <Typography variant="h2" sx={{ fontSize: titleSize, maxWidth: 720 }}>
        {title}
      </Typography>
      {subtitle && (
        <Typography
          color="text.secondary"
          sx={{ mt: small ? 0.5 : 1.5, fontSize: small ? 15 : 17, maxWidth: 620 }}
        >
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}

function TitleBox({ title, fontSize }) {
  const dot = {
    position: "relative",
    flexShrink: 0,
    width: 10,
    height: 10,
    borderRadius: "50%",
    border: 2,
    borderColor: "primary.main",
    transition: "border-color 0.3s, background-color 0.3s",
  };

  return (
    <Box
      sx={{
        position: "relative",
        overflow: "hidden",
        display: "inline-flex",
        alignItems: "center",
        gap: { xs: 2, md: 3 },
        px: { xs: 2.5, md: 4 },
        py: { xs: 1.25, md: 1.75 },
        border: 2,
        borderColor: "primary.main",
        borderRadius: 1,
        cursor: "default",
        "&:hover .title-fill": { transform: "scaleX(1)" },
        "&:hover .title-text": { color: "primary.contrastText" },
        "&:hover .title-dot": {
          borderColor: "primary.contrastText",
          bgcolor: "primary.contrastText",
        },
      }}
    >
      <Box
        className="title-fill"
        sx={{
          position: "absolute",
          inset: 0,
          bgcolor: "primary.main",
          transform: "scaleX(0)",
          transformOrigin: "left",
          transition: "transform 0.35s ease-out",
        }}
      />
      <Box className="title-dot" sx={dot} />
      <Typography
        variant="h2"
        className="title-text"
        sx={{ position: "relative", fontSize, transition: "color 0.3s" }}
      >
        {title}
      </Typography>
      <Box className="title-dot" sx={dot} />
    </Box>
  );
}
