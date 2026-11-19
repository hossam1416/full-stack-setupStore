import { Box, Container } from "@mui/material";

// One full-width band of the landing page.
// `tinted` gives every other band the paper background, with hairlines above and below.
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
