import { Box, Container } from "@mui/material";

export default function LandingSection({ tinted = false, children }) {
  return (
    <Box
      component="section"
      sx={{
        py: { xs: 8, md: 12 },
        ...(tinted && { bgcolor: "background.paper", borderBlock: 1, borderColor: "divider" }),
      }}
    >
      <Container maxWidth="lg">{children}</Container>
    </Box>
  );
}
