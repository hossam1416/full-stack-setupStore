"use client";

import { useRef, useState } from "react";
import {
  Autocomplete,
  Box,
  Button,
  ButtonBase,
  Slider,
  TextField,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CheckIcon from "@mui/icons-material/Check";
import MonoLabel from "@/components/MonoLabel";
import { useApi } from "@/hooks/useApi";
import { buildService } from "@/services/buildService";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { tint } from "@/theme/patterns";

// One main question on its own screen:
//   single -> pick one option, the next question comes by itself
//   multi  -> pick any number, then Next
//   number -> the budget: a slider and a field
//   parts  -> tick the parts you have, then find each one in the store
export default function QuestionStep({ question, value, onAnswer, onNext, onBack }) {
  const empty =
    question.type === "parts" ? !Object.keys(value ?? {}).length : !(value ?? []).length;
  // The step is remounted for every question (key), so this resets on each one
  const movingOn = useRef(false);
  const pickSingle = (option) => {
    onAnswer(option);
    // a double click must not skip the next question
    if (movingOn.current) return;
    movingOn.current = true;
    setTimeout(onNext, 180); // a short moment to see the choice
  };
  const toggleMulti = (option) => {
    const list = value ?? [];
    onAnswer(list.includes(option) ? list.filter((v) => v !== option) : [...list, option]);
  };

  return (
    <Box>
      <Typography variant="h4" sx={{ fontSize: { xs: 22, md: 26 }, mb: question.help ? 1 : 3 }}>
        {question.text}
      </Typography>
      {question.help && (
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          {question.help}
        </Typography>
      )}

      {question.type === "number" && (
        <Budget question={question} value={value ?? question.min} onChange={onAnswer} />
      )}

      {question.type === "parts" && (
        <OwnedParts question={question} value={value ?? {}} onChange={onAnswer} />
      )}

      {(question.type === "single" || question.type === "multi") && (
        <Box sx={{ display: "grid", gap: 1 }}>
          {question.options.map((option) => (
            <Option
              key={option.value}
              label={option.label}
              selected={
                question.type === "multi"
                  ? (value ?? []).includes(option.value)
                  : value === option.value
              }
              multi={question.type === "multi"}
              onClick={() =>
                question.type === "multi" ? toggleMulti(option.value) : pickSingle(option.value)
              }
            />
          ))}
        </Box>
      )}

      <Box sx={{ display: "flex", justifyContent: "space-between", mt: 4 }}>
        {onBack ? (
          <Button startIcon={<ArrowBackIcon />} onClick={onBack} color="inherit">
            Back
          </Button>
        ) : (
          <span />
        )}
        {question.type !== "single" && (
          <Button variant="contained" onClick={onNext}>
            {question.type !== "number" && empty ? "Skip" : "Next"}
          </Button>
        )}
        {question.type === "single" && value && <Button onClick={onNext}>Next</Button>}
      </Box>
    </Box>
  );
}

// The last screen: every optional preference on one page, all of them skippable.
// Clicking a chosen option again clears it.
export function ExtrasStep({ questions, answers, onAnswer, onBack, onNext }) {
  return (
    <Box>
      <Typography variant="h4" sx={{ fontSize: { xs: 22, md: 26 }, mb: 1 }}>
        A few last preferences
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        All optional: skip what you don&apos;t mind.
      </Typography>

      <Box sx={{ display: "grid", gap: 2.5 }}>
        {questions.map((question) => (
          <Box key={question.id}>
            <Typography fontWeight={600} sx={{ mb: 1 }}>
              {question.text}
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
              {question.options.map((option) => {
                const selected = answers[question.id] === option.value;
                return (
                  <ButtonBase
                    key={option.value}
                    onClick={() => onAnswer(question.id, selected ? undefined : option.value)}
                    aria-pressed={selected}
                    sx={{
                      px: 1.5,
                      py: 0.75,
                      border: 1,
                      borderRadius: 1,
                      borderColor: selected ? "primary.main" : "divider",
                      bgcolor: selected ? tint() : "background.paper",
                      color: selected ? "primary.main" : "text.primary",
                      fontSize: 14,
                      fontWeight: 600,
                      "&:hover": { borderColor: "primary.main" },
                    }}
                  >
                    {option.label}
                  </ButtonBase>
                );
              })}
            </Box>
          </Box>
        ))}
      </Box>

      <Box sx={{ display: "flex", justifyContent: "space-between", mt: 4 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={onBack} color="inherit">
          Back
        </Button>
        <Button variant="contained" size="large" onClick={onNext}>
          Review my answers
        </Button>
      </Box>
    </Box>
  );
}

// A full-width answer: label, and a ✓ (or a box for "multi") on the right
function Option({ label, selected, multi, onClick }) {
  return (
    <ButtonBase
      onClick={onClick}
      aria-pressed={selected}
      sx={{
        justifyContent: "space-between",
        gap: 2,
        px: 2,
        py: 1.5,
        border: 1,
        borderRadius: 1,
        borderColor: selected ? "primary.main" : "divider",
        bgcolor: selected ? tint() : "background.paper",
        textAlign: "left",
        fontSize: 15,
        fontWeight: 600,
        transition: "border-color 0.15s, background-color 0.15s",
        "&:hover": { borderColor: "primary.main" },
      }}
    >
      {label}
      <Box
        sx={{
          width: 20,
          height: 20,
          flexShrink: 0,
          display: "grid",
          placeItems: "center",
          border: 1,
          borderRadius: multi ? 0.5 : "50%",
          borderColor: selected ? "primary.main" : "divider",
          bgcolor: selected ? "primary.main" : "transparent",
          color: "primary.contrastText",
        }}
      >
        {selected && <CheckIcon sx={{ fontSize: 14 }} />}
      </Box>
    </ButtonBase>
  );
}

// "parts": the answer is { slot: productId }. A ticked part opens a search of that
// slot's products; a part left empty (not in the store) is not sent, so the engine
// picks one like for any other slot.
function OwnedParts({ question, value, onChange }) {
  const [ticked, setTicked] = useState(() => Object.keys(value));
  const without = (slot) =>
    Object.fromEntries(Object.entries(value).filter(([key]) => key !== slot));

  const toggle = (slot) => {
    if (ticked.includes(slot)) {
      setTicked(ticked.filter((s) => s !== slot));
      onChange(without(slot));
    } else {
      setTicked([...ticked, slot]);
    }
  };

  return (
    <Box sx={{ display: "grid", gap: 1 }}>
      {question.options.map((option) => (
        <Box key={option.value}>
          <Option
            label={option.label}
            selected={ticked.includes(option.value)}
            multi
            onClick={() => toggle(option.value)}
          />
          {ticked.includes(option.value) && (
            <PartSearch
              slot={option.value}
              productId={value[option.value]}
              onPick={(id) =>
                onChange(id ? { ...value, [option.value]: id } : without(option.value))
              }
            />
          )}
        </Box>
      ))}
    </Box>
  );
}

// Every product of one slot (POST /builder/options, the manual builder's list)
function PartSearch({ slot, productId, onPick }) {
  const { data, loading } = useApi(() => buildService.options(slot, {}), [slot]);
  const products = data ?? [];
  const selected = products.find((p) => p._id === productId) ?? null;

  return (
    <Box sx={{ mt: 1, mb: 1, pl: 2, borderLeft: 2, borderColor: "primary.main" }}>
      <Autocomplete
        size="small"
        options={products}
        loading={loading}
        value={selected}
        onChange={(_, product) => onPick(product?._id)}
        getOptionLabel={(product) => product.name}
        isOptionEqualToValue={(a, b) => a._id === b._id}
        renderInput={(params) => <TextField {...params} label="Which one? Search the store" />}
      />
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
        Not in the list? Leave it empty and we&apos;ll choose one for you.
      </Typography>
    </Box>
  );
}

// The budget: a big number, a slider and a field for an exact amount
function Budget({ question, value, onChange }) {
  const clamp = (n) => Math.min(Math.max(n, question.min), question.max);

  return (
    <Box>
      <Typography sx={{ fontFamily: FONTS.mono, fontSize: { xs: 32, md: 40 }, mb: 1 }}>
        {formatPrice(value)}
      </Typography>
      <Slider
        value={value}
        min={question.min}
        max={question.max}
        step={question.step ?? 50}
        onChange={(_, n) => onChange(n)}
        aria-label="Budget"
      />
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 2 }}>
        <MonoLabel>{formatPrice(question.min)}</MonoLabel>
        <MonoLabel>{formatPrice(question.max)}</MonoLabel>
      </Box>
      <TextField
        label="Exact amount (JOD)"
        type="number"
        size="small"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        // typing "1500" passes through 1, 15, 150: only bring it into range when done
        onBlur={() => onChange(clamp(value || question.min))}
        slotProps={{ htmlInput: { min: question.min, max: question.max, step: question.step } }}
      />
    </Box>
  );
}
