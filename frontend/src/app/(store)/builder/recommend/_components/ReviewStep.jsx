"use client";

import { Box, Button, ButtonBase, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import MonoLabel from "@/components/MonoLabel";
import { BUILDER_SLOTS } from "@/utils/builderSlots";
import { formatPrice } from "@/utils/format";
import { HAIRLINE, tint } from "@/theme/patterns";

// The last screen before the builds: every answer on one page.
//   What will you mainly use this PC for?     Gaming                    ✎
//   Which games do you play?                  Cyberpunk 2077, CS2       ✎
// A click on a line goes back to that question. Optional preferences left empty
// are not listed; a skipped main question says "Skipped".
export default function ReviewStep({ questions, answers, onEdit, onBack, onSubmit, sending }) {
  const lines = questions
    .map((question) => ({ question, text: answerText(question, answers[question.id]) }))
    .filter((line) => line.text || line.question.group !== "extra");

  return (
    <Box>
      <Typography variant="h4" sx={{ fontSize: { xs: 22, md: 26 }, mb: 1 }}>
        Check your answers
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Click an answer to change it. The builds are made from these.
      </Typography>

      <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1, bgcolor: "background.paper" }}>
        {lines.map(({ question, text }) => (
          <ButtonBase
            key={question.id}
            onClick={() => onEdit(question)}
            sx={{
              width: "100%",
              display: "grid",
              gridTemplateColumns: { xs: "1fr auto", sm: "1fr 1fr auto" },
              alignItems: "center",
              gap: { xs: 0.5, sm: 2 },
              px: 2,
              py: 1.5,
              textAlign: "left",
              "& + &": { borderTop: HAIRLINE },
              "&:hover": { bgcolor: tint() },
              "&:hover .edit": { color: "primary.main" },
            }}
          >
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ gridColumn: { xs: "1 / -1", sm: "auto" } }}
            >
              {question.text}
            </Typography>
            <Typography
              variant="body2"
              fontWeight={600}
              color={text ? "text.primary" : "text.disabled"}
            >
              {text ?? "Skipped"}
            </Typography>
            <EditOutlinedIcon className="edit" sx={{ fontSize: 18, color: "text.secondary" }} />
          </ButtonBase>
        ))}
      </Box>

      <Box sx={{ display: "flex", justifyContent: "space-between", mt: 4 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={onBack} color="inherit">
          Back
        </Button>
        <Button variant="contained" size="large" onClick={onSubmit} loading={sending}>
          See my builds
        </Button>
      </Box>
      <MonoLabel sx={{ display: "block", textAlign: "right", mt: 1, textTransform: "none" }}>
        Every build is checked for compatibility before it is shown.
      </MonoLabel>
    </Box>
  );
}

// The answer as the user saw it: option labels, the budget in JOD, the parts they own.
// null when there is no answer.
function answerText(question, value) {
  const empty =
    value === undefined ||
    value === null ||
    value === "" ||
    (Array.isArray(value) && value.length === 0) ||
    (typeof value === "object" && Object.keys(value).length === 0);
  if (empty) return null;

  const label = (v) => question.options?.find((o) => o.value === v)?.label ?? v;

  switch (question.type) {
    case "number":
      return formatPrice(value);
    case "multi":
      return value.map(label).join(", ");
    case "parts":
      return Object.keys(value)
        .map((slot) => BUILDER_SLOTS.find((s) => s.key === slot)?.label ?? slot)
        .join(", ");
    default:
      return label(value);
  }
}
