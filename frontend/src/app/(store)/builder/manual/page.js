"use client";

import { useEffect, useState } from "react";
import { Box, Button, ButtonBase, Container, Drawer, Typography } from "@mui/material";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useApi } from "@/hooks/useApi";
import { buildService } from "@/services/buildService";
import MonoLabel from "@/components/MonoLabel";
import { BUILDER_SLOTS } from "@/utils/builderSlots";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { HAIRLINE } from "@/theme/patterns";
import { readDraft, saveDraft, toComponents } from "../_components/draft";
import SlotRow from "./_components/SlotRow";
import BuildPanel from "./_components/BuildPanel";
import BuildInsights from "./_components/BuildInsights";

const HEADER_HEIGHT = 64; // the store header is sticky: the panel sticks just below it

// The next slot without a part, starting after `from` (and wrapping around), or null
function nextEmptySlot(parts, from) {
  const i = BUILDER_SLOTS.findIndex((s) => s.key === from);
  const order = [...BUILDER_SLOTS.slice(i + 1), ...BUILDER_SLOTS.slice(0, i + 1)];
  return order.find((s) => !parts[s.key])?.key ?? null;
}

// /builder/manual: the steps on the left (motherboard first, like a real build), one open
// at a time (the next one opens by itself after a choice), the build on the right
// (a bottom bar + sheet on phones). Drag a part onto the build or press +.
// The build is saved in the browser as a draft.
export default function ManualBuilderPage() {
  const [parts, setParts] = useState(readDraft); // { motherboard: product, ... }
  const [open, setOpen] = useState(() => nextEmptySlot(readDraft(), "case") ?? "motherboard");
  const [dragging, setDragging] = useState(null); // { slot, product } while a card is dragged
  const [sheetOpen, setSheetOpen] = useState(false); // the build sheet on phones
  // The power button: "on" / "failed" for one exact set of parts. Changing a part
  // turns the PC off again, without an effect: the saved key simply stops matching.
  const [power, setPower] = useState({ state: "off", key: "" });
  // The drawing of the build: "2d" or "3d" (one value, so the desktop panel and the
  // phone sheet show the same one)
  const [view, setView] = useState("2d");

  useEffect(() => saveDraft(parts), [parts]);

  const components = toComponents(parts);
  const count = Object.keys(parts).length;
  const { data: check } = useApi(
    () => (count ? buildService.check(components) : Promise.resolve(null)),
    [components],
  );

  const powerKey = JSON.stringify(components);
  const powerState = power.key === powerKey ? power.state : "off";
  // On: every check passes. Off again on a second press. Problems: "failed" (shown in red)
  function pressPower() {
    if (powerState === "on") return setPower({ state: "off", key: powerKey });
    setPower({ state: check?.overallCompatible ? "on" : "failed", key: powerKey });
  }
  const problems = check?.checks.filter((c) => !c.compatible).length ?? 0;

  function choose(slot, product) {
    const next = { ...parts, [slot]: product };
    setParts(next);
    setOpen(nextEmptySlot(next, slot));
  }

  const remove = (slot) => setParts(({ [slot]: _removed, ...rest }) => rest);

  const panel = (
    <BuildPanel
      parts={parts}
      check={check}
      power={powerState}
      onPower={pressPower}
      view={view}
      onView={setView}
      dragging={dragging}
      onDrop={() => dragging && choose(dragging.slot, dragging.product)}
      onRemove={remove}
      onClear={() => {
        setParts({});
        setOpen("motherboard");
      }}
      onPickSlot={(slot) => {
        setOpen(slot);
        setSheetOpen(false); // on phones, close the sheet to show the row
      }}
    />
  );

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 4, md: 5 } }}>
      <MonoLabel color="primary.main">/ PC Builder</MonoLabel>
      <Typography variant="h2" sx={{ fontSize: { xs: 28, md: 36 }, mt: 0.5, mb: 1 }}>
        Build it yourself
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3, maxWidth: 640 }}>
        Build it in the real order, starting with the motherboard. Drag a part onto your build or
        press +, and the next step opens. Only parts that fit what you picked are shown.
      </Typography>

      <Box
        sx={{
          display: "grid",
          // minmax(0, 1fr): the column never grows wider than the screen because of a long row
          gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 360px" },
          gap: 4,
          alignItems: "start",
        }}
      >
        <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 1.5 }}>
          {BUILDER_SLOTS.map((slot, index) => {
            // the other chosen parts: each option is checked against them
            const { [slot.key]: _own, ...others } = components;
            return (
              <SlotRow
                key={slot.key}
                slot={slot}
                step={index + 1}
                parts={parts}
                check={check}
                chosen={parts[slot.key]}
                open={open === slot.key}
                onToggle={() => setOpen(open === slot.key ? null : slot.key)}
                components={others}
                onChoose={choose}
                onDragStart={(slotKey, product) => setDragging({ slot: slotKey, product })}
                onDragEnd={() => setDragging(null)}
              />
            );
          })}

          {/* tips, power used and CPU/GPU balance, right under the steps */}
          <BuildInsights parts={parts} check={check} onOpen={setOpen} />
        </Box>

        {/* desktop: the build stays in view on the right */}
        <Box
          sx={{
            display: { xs: "none", lg: "block" },
            position: "sticky",
            top: HEADER_HEIGHT + 16,
            // taller than the screen: it scrolls inside instead of being cut off
            maxHeight: `calc(100vh - ${HEADER_HEIGHT + 32}px)`,
            overflowY: "auto",
          }}
        >
          {panel}
        </Box>
      </Box>

      {/* phone / tablet: a bar at the bottom that opens the build */}
      <Box sx={{ display: { lg: "none" }, height: 72 }} />
      <ButtonBase
        onClick={() => setSheetOpen(true)}
        sx={{
          display: { xs: "flex", lg: "none" },
          position: "fixed",
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: (theme) => theme.zIndex.appBar,
          justifyContent: "space-between",
          gap: 2,
          px: 2,
          py: 1.5,
          borderTop: HAIRLINE,
          bgcolor: "background.paper",
        }}
      >
        <Box sx={{ textAlign: "left" }}>
          <MonoLabel>
            {count}/{BUILDER_SLOTS.length} parts
          </MonoLabel>
          <Typography sx={{ fontFamily: FONTS.mono, fontSize: 18 }}>
            {formatPrice(Object.values(parts).reduce((sum, p) => sum + p.price, 0))}
          </Typography>
        </Box>
        {check && (
          <MonoLabel color={problems ? "error.main" : "success.main"}>
            {problems ? `✗ ${problems} ${problems === 1 ? "problem" : "problems"}` : "✓ compatible"}
          </MonoLabel>
        )}
        <Button component="span" variant="contained" size="small" endIcon={<KeyboardArrowUpIcon />}>
          Your build
        </Button>
      </ButtonBase>
      <Drawer
        anchor="bottom"
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        sx={{ display: { lg: "none" } }}
        slotProps={{ paper: { sx: { maxHeight: "85vh" } } }}
      >
        {/* a clear way back to the parts list (tapping outside the sheet also closes it) */}
        <Box
          sx={{
            position: "sticky",
            top: 0,
            zIndex: 1,
            bgcolor: "background.paper",
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => setSheetOpen(false)}
            sx={{ m: 0.5, color: "text.primary" }}
          >
            Back to parts
          </Button>
        </Box>
        {panel}
      </Drawer>
    </Container>
  );
}
