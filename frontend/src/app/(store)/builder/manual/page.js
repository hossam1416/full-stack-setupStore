"use client";

import { useEffect, useState } from "react";
import { Box, Button, ButtonBase, Container, Drawer, Typography } from "@mui/material";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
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

const HEADER_HEIGHT = 64; // the store header is sticky: the panel sticks just below it

// The next slot without a part, starting after `from` (and wrapping around), or null
function nextEmptySlot(parts, from) {
  const i = BUILDER_SLOTS.findIndex((s) => s.key === from);
  const order = [...BUILDER_SLOTS.slice(i + 1), ...BUILDER_SLOTS.slice(0, i + 1)];
  return order.find((s) => !parts[s.key])?.key ?? null;
}

// /builder/manual: the slots on the left, one open at a time (the next one opens by itself
// after a choice), the build on the right (a bottom bar + sheet on phones).
// Drag a part onto the build or press +. The build is saved in the browser as a draft.
export default function ManualBuilderPage() {
  const [parts, setParts] = useState(readDraft); // { cpu: product, ... }
  const [open, setOpen] = useState(() => nextEmptySlot(readDraft(), "case") ?? "cpu");
  const [dragging, setDragging] = useState(null); // { slot, product } while a card is dragged
  const [sheetOpen, setSheetOpen] = useState(false); // the build sheet on phones

  useEffect(() => saveDraft(parts), [parts]);

  const components = toComponents(parts);
  const count = Object.keys(parts).length;
  const { data: check } = useApi(
    () => (count ? buildService.check(components) : Promise.resolve(null)),
    [components],
  );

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
      dragging={dragging}
      onDrop={() => dragging && choose(dragging.slot, dragging.product)}
      onRemove={remove}
      onClear={() => {
        setParts({});
        setOpen("cpu");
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
        Go slot by slot: drag a part onto your build or press +, and the next slot opens. Only parts
        that fit what you picked are shown.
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
          {BUILDER_SLOTS.map((slot) => {
            // the other chosen parts: each option is checked against them
            const { [slot.key]: _own, ...others } = components;
            return (
              <SlotRow
                key={slot.key}
                slot={slot}
                chosen={parts[slot.key]}
                open={open === slot.key}
                onToggle={() => setOpen(open === slot.key ? null : slot.key)}
                components={others}
                recommendedWattage={check?.recommendedWattage}
                onChoose={choose}
                onDragStart={(slotKey, product) => setDragging({ slot: slotKey, product })}
                onDragEnd={() => setDragging(null)}
              />
            );
          })}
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
          <MonoLabel color={check.overallCompatible ? "success.main" : "error.main"}>
            {check.overallCompatible ? "✓ compatible" : "✗ check issues"}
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
        {panel}
      </Drawer>
    </Container>
  );
}
