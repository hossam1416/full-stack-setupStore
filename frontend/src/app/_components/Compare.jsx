import { Box, Grid, Typography } from "@mui/material";
import SectionHeading from "@/components/SectionHeading";
import MonoLabel from "@/components/MonoLabel";
import { FONTS } from "@/theme/theme";
import LandingSection from "./LandingSection";
import { COMPARE } from "./content";

// Text on one side, a sample comparison table on the other.
export default function Compare() {
  return (
    <LandingSection tinted>
      <Grid container spacing={{ xs: 2, md: 8 }} alignItems="center">
        <Grid size={{ xs: 12, md: 5 }}>
          <SectionHeading label={COMPARE.label} title={COMPARE.title} subtitle={COMPARE.subtitle} />
        </Grid>
        <Grid size={{ xs: 12, md: 7 }}>
          <CompareTable {...COMPARE.example} />
        </Grid>
      </Grid>
    </LandingSection>
  );
}

// Sample of the compare page: the better value in each row is shown in green.
function CompareTable({ products, rows }) {
  return (
    <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.default" }}>
      <Row>
        <MonoLabel>Sample</MonoLabel>
        {products.map((name) => (
          <Typography key={name} variant="body2" fontWeight={700}>
            {name}
          </Typography>
        ))}
      </Row>

      {rows.map(({ spec, values, better }) => (
        <Row key={spec}>
          <MonoLabel>{spec}</MonoLabel>
          {values.map((value, i) => (
            <Typography
              key={i}
              sx={{
                fontFamily: FONTS.mono,
                fontSize: 15,
                color: i === better ? "success.main" : "text.primary",
                fontWeight: i === better ? 500 : 400,
              }}
            >
              {value}
              {i === better && " ▲"}
            </Typography>
          ))}
        </Row>
      ))}
    </Box>
  );
}

function Row({ children }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr 1fr",
        alignItems: "center",
        gap: 2,
        px: { xs: 2, sm: 3 },
        py: 1.75,
        "& + &": { borderTop: 1, borderColor: "divider" },
      }}
    >
      {children}
    </Box>
  );
}
