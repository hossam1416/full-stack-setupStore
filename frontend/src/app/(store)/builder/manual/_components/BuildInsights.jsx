"use client";

import { Box, ButtonBase, Typography } from "@mui/material";
import LightbulbOutlinedIcon from "@mui/icons-material/LightbulbOutlined";
import MonoLabel from "@/components/MonoLabel";
import { tint } from "@/theme/patterns";
import { tipsFor } from "./guide";

// Under the steps, on the page itself (not hidden in the side panel):
//   [ Tips about the build ]   [ Power used  /  CPU-GPU balance ]
// check: the answer of POST /builder/check-compatibility (null while nothing is chosen).
// onOpen(slot): opens the step a tip is about.
export default function BuildInsights({ parts, check, onOpen }) {
  const tips = tipsFor(parts, check);
  const balance = check?.performance;
  const showMeters = check?.estimatedPower > 0 || (balance && balance.cpu !== null);

  if (tips.length === 0 && !showMeters) return null;

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { md: tips.length && showMeters ? "1fr 1fr" : "1fr" },
        gap: 1.5,
        alignItems: "start",
      }}
    >
      {tips.length > 0 && (
        <Card title="Tips">
          {tips.map((tip) => (
            <ButtonBase
              key={tip.text}
              onClick={() => onOpen(tip.slot)}
              sx={{
                justifyContent: "flex-start",
                alignItems: "flex-start",
                gap: 1,
                px: 1.25,
                py: 1,
                borderRadius: 1,
                textAlign: "left",
                bgcolor: tint(0.1, "warning"),
                "&:hover": { bgcolor: tint(0.18, "warning") },
              }}
            >
              <LightbulbOutlinedIcon sx={{ fontSize: 18, color: "warning.main", mt: "1px" }} />
              <Typography variant="body2">{tip.text}</Typography>
            </ButtonBase>
          ))}
        </Card>
      )}

      {showMeters && (
        <Card title="Performance & power">
          {check.estimatedPower > 0 && <PowerMeter check={check} psu={parts.psu} />}
          {balance && <Balance performance={balance} />}
        </Card>
      )}
    </Box>
  );
}

function Card({ title, children }) {
  return (
    <Box
      sx={{
        p: 2,
        display: "grid",
        gap: 1.5,
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        bgcolor: "background.paper",
      }}
    >
      <MonoLabel color="primary.main">/ {title}</MonoLabel>
      {children}
    </Box>
  );
}

// How much power the build uses, against the chosen power supply:
//   ≈ 480W of 650W  [██████░░░░]
// Green under 80% of the PSU, orange up to 100%, red above. Without a PSU: what to look for.
function PowerMeter({ check, psu }) {
  const wattage = psu?.specs?.Wattage;
  const used = wattage ? check.estimatedPower / wattage : 0;
  const color = used > 1 ? "error.main" : used > 0.8 ? "warning.main" : "success.main";

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.75 }}>
        <MonoLabel sx={{ fontSize: 11 }}>Power</MonoLabel>
        <MonoLabel sx={{ textTransform: "none" }}>
          ≈ {check.estimatedPower}W{wattage ? ` of ${wattage}W` : ""}
        </MonoLabel>
      </Box>
      {wattage ? (
        <Bar value={used} color={color} />
      ) : (
        <Typography variant="caption" color="text.secondary">
          Pick a power supply of at least {check.recommendedWattage}W
        </Typography>
      )}
    </Box>
  );
}

// CPU and GPU strength side by side (0-100, the strongest in the store = 100).
// A big gap means one part waits for the other.
const BALANCE_GAP = 30;

function Balance({ performance }) {
  const { cpu, gpu } = performance;
  if (cpu === null || gpu === null) return null;

  let verdict = { text: "CPU and graphics card are well matched", color: "success.main" };
  if (gpu - cpu > BALANCE_GAP) {
    verdict = { text: "The CPU may hold this graphics card back", color: "warning.main" };
  } else if (cpu - gpu > BALANCE_GAP) {
    verdict = { text: "The graphics card is the weak part of this build", color: "warning.main" };
  }

  return (
    <Box sx={{ display: "grid", gap: 0.75 }}>
      {[
        ["CPU", cpu],
        ["GPU", gpu],
      ].map(([label, score]) => (
        <Box
          key={label}
          sx={{
            display: "grid",
            gridTemplateColumns: "36px 1fr 36px",
            gap: 1,
            alignItems: "center",
          }}
        >
          <MonoLabel sx={{ fontSize: 11 }}>{label}</MonoLabel>
          <Bar value={score / 100} color="primary.main" />
          <MonoLabel sx={{ fontSize: 11, textAlign: "right" }}>{Math.round(score)}</MonoLabel>
        </Box>
      ))}
      <Typography variant="caption" color={verdict.color}>
        {verdict.text}
      </Typography>
    </Box>
  );
}

// A thin bar filled to `value` (0-1); it slides to its new length when the value changes
function Bar({ value, color }) {
  return (
    <Box sx={{ height: 6, borderRadius: 3, bgcolor: "divider", overflow: "hidden" }}>
      <Box
        sx={{
          height: "100%",
          width: `${Math.min(value, 1) * 100}%`,
          bgcolor: color,
          transition: "width 0.4s ease-out",
        }}
      />
    </Box>
  );
}
