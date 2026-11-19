import Link from "next/link";
import { Box, Button, Container, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import Logo from "@/components/Logo";
import { gridPattern } from "@/theme/patterns";
import { FINAL_CTA } from "./content";

// Last call to action before the footer: a framed block on the blueprint grid.
export default function FinalCta() {
  return (
    <Box component="section" sx={{ py: { xs: 8, md: 12 } }}>
      <Container maxWidth="lg">
        <Box
          sx={{
            border: 1,
            borderColor: "divider",
            borderRadius: 1,
            px: { xs: 3, md: 6 },
            py: { xs: 5, md: 6 },
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
            alignItems: { md: "center" },
            gap: 4,
            ...gridPattern(32),
          }}
        >
          <Logo variant="mark" height={56} />
          <Box sx={{ flex: 1 }}>
            <Typography variant="h2" sx={{ fontSize: { xs: 30, md: 40 } }}>
              {FINAL_CTA.title}
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              {FINAL_CTA.text}
            </Typography>
          </Box>
          <Button
            component={Link}
            href="/register"
            variant="contained"
            size="large"
            endIcon={<ArrowForwardIcon />}
            sx={{ alignSelf: { xs: "flex-start", md: "center" } }}
          >
            Create account
          </Button>
        </Box>
      </Container>
    </Box>
  );
}
