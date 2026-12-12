"use client";

import { createContext, useContext } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Box } from "@mui/material";
import { FONTS } from "@/theme/theme";

// Colors from the theme, so the drawing follows light / dark mode
const LINE = "var(--mui-palette-divider)";
const ACCENT = "var(--mui-palette-primary-main)";
const GREEN = "var(--mui-palette-success-main)";
const RED = "var(--mui-palette-error-main)";
const TINT = "rgba(var(--mui-palette-primary-mainChannel) / 0.08)";
const MUTED = "var(--mui-palette-text-secondary)";

// Side view of a PC (window side): rear on the left, front on the right, PSU at the bottom.
// viewBox 320 x 360. Every part has:
//   ghost: its outline while the slot is empty (dashed)
//   draw:  the real-looking part, shaped by its specs (GPU length, air or liquid cooler...)
//   label: [x, y] of the small text next to it
// Drawn in this order, so later parts are on top (the CPU over its cooler...).
const PARTS = {
  case: {
    ghost: () => <rect x="6" y="6" width="308" height="348" rx="8" />,
    draw: Case,
    label: [14, 20],
  },
  psu: {
    ghost: () => <rect x="14" y="282" width="130" height="62" rx="3" />,
    draw: Psu,
    label: [18, 276],
  },
  motherboard: {
    ghost: () => <rect x="30" y="26" width="196" height="226" rx="3" />,
    draw: Motherboard,
    label: [36, 262],
  },
  cooler: { ghost: () => <circle cx="114" cy="88" r="34" />, draw: Cooler, label: [76, 138] },
  cpu: {
    ghost: () => <rect x="96" y="70" width="36" height="36" rx="2" />,
    draw: Cpu,
    label: [96, 64],
  },
  ram: {
    ghost: () =>
      [0, 1, 2, 3].map((i) => <rect key={i} x={176 + i * 9} y="38" width="5" height="88" />),
    draw: Ram,
    label: [172, 32],
  },
  storage: {
    ghost: () => <rect x="118" y="196" width="50" height="9" rx="1" />,
    draw: Storage,
    label: [118, 216],
  },
  gpu: {
    ghost: () => <rect x="22" y="152" width="200" height="34" rx="3" />,
    draw: Gpu,
    label: [26, 198],
  },
};

const LABELS = {
  case: "CASE",
  psu: "PSU",
  motherboard: "BOARD",
  cooler: "COOLER",
  cpu: "CPU",
  ram: "RAM",
  storage: "M.2",
  gpu: "GPU",
};

const spec = (product, name) => product?.specs?.[name];
const hasRgb = (product) => String(spec(product, "RGB")).toLowerCase() === "yes";

// How each part comes in when it's chosen, like putting it in a real case:
// the board slides onto its standoffs, the CPU drops into the socket, the RAM is pushed
// down into its slots, the graphics card slides in from the back...
const ENTER = {
  case: { opacity: 0, scale: 0.96 },
  psu: { opacity: 0, x: -24 },
  motherboard: { opacity: 0, x: -16 },
  cooler: { opacity: 0, y: -18 },
  cpu: { opacity: 0, y: -14 },
  ram: { opacity: 0, y: -22 },
  storage: { opacity: 0, x: 16 },
  gpu: { opacity: 0, x: -30 },
};

// RGB lighting cycles through these colors (only for parts whose "RGB" spec is Yes)
const RGB_COLORS = ["#ef4444", "#f59e0b", "#22c55e", "#06b6d4", "#8b5cf6", "#ec4899", "#ef4444"];

// "off" | "on" | "failed", shared with every part (the fans read it to spin)
const PowerContext = createContext("off");

// The drawing. A chosen part slides into place; while a card is dragged, its spot lights up.
// Clicking a part opens that slot.
// power "on": every fan spins, RGB parts light up and arrows show the air going
// from the front fans to the back. "failed": the case flashes red.
export default function CaseBlueprint({ parts, power = "off", draggingSlot, onPickSlot }) {
  const reduceMotion = useReducedMotion();

  return (
    <PowerContext.Provider value={power}>
      <Box
        component="svg"
        viewBox="0 0 320 360"
        role="img"
        aria-label={`Your build, drawn as a PC${power === "on" ? ", running" : ""}`}
        sx={{ display: "block", width: "100%", height: "auto", maxHeight: 260 }}
      >
        {Object.entries(PARTS).map(([slot, part]) => {
          const product = parts[slot];
          const target = draggingSlot === slot;
          const Draw = part.draw;
          const [lx, ly] = part.label;
          const detail = product && detailFor(slot, product);

          return (
            <g
              key={slot}
              onClick={() => onPickSlot(slot)}
              style={{ cursor: "pointer" }}
              aria-label={`${LABELS[slot]}${product ? `: ${product.name}` : ": empty"}`}
            >
              {/* empty spot: dashed outline (blue while a matching card is dragged) */}
              {!product && (
                <g
                  fill={target ? TINT : "transparent"}
                  stroke={target ? ACCENT : LINE}
                  strokeWidth="1"
                  strokeDasharray="3 3"
                >
                  {part.ghost()}
                </g>
              )}

              {/* the part itself, dropping into place when it's chosen or changed */}
              <AnimatePresence>
                {product && (
                  <motion.g
                    key={product._id}
                    initial={reduceMotion ? false : ENTER[slot]}
                    animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.45, ease: "easeOut" }}
                    stroke={ACCENT}
                    strokeWidth="1.2"
                    fill="none"
                  >
                    <Draw product={product} />
                  </motion.g>
                )}
              </AnimatePresence>

              <text
                x={lx}
                y={ly}
                fill={product || target ? ACCENT : MUTED}
                style={{ fontFamily: FONTS.mono, fontSize: 7.5, letterSpacing: "0.06em" }}
              >
                {LABELS[slot]}
                {detail && ` · ${detail}`}
              </text>
            </g>
          );
        })}

        {power === "on" && parts.case && !reduceMotion && <Airflow />}
        {power === "failed" && <FailFlash />}
      </Box>
    </PowerContext.Provider>
  );
}

// Arrows moving from the front intake fans (right) to the rear exhaust (left)
function Airflow() {
  return (
    <g stroke={ACCENT} strokeWidth="1.2" fill="none" pointerEvents="none">
      {[60, 130, 230].map((y, i) => (
        <motion.path
          key={y}
          d={`M 0 ${y - 4} L -5 ${y} L 0 ${y + 4}`}
          initial={{ x: 250, opacity: 0 }}
          animate={{ x: [250, 40], opacity: [0, 0.8, 0.8, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "linear", delay: i * 0.6 }}
        />
      ))}
    </g>
  );
}

// The PC refused to start: the outline blinks red twice
function FailFlash() {
  return (
    <motion.rect
      x="4"
      y="4"
      width="312"
      height="352"
      rx="9"
      fill="rgba(var(--mui-palette-error-mainChannel) / 0.06)"
      stroke={RED}
      strokeWidth="2"
      pointerEvents="none"
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 0.2, 1, 0.6] }}
      transition={{ duration: 1 }}
    />
  );
}

// A thin strip of light that cycles through the RGB colors while the PC is on
function RgbStrip(props) {
  const power = useContext(PowerContext);
  const reduceMotion = useReducedMotion();
  if (power !== "on") return null;

  return (
    <motion.rect
      {...props}
      stroke="none"
      animate={reduceMotion ? { fill: RGB_COLORS[0] } : { fill: RGB_COLORS }}
      transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
    />
  );
}

// The short spec shown next to a chosen part ("AM5", "32GB DDR5", "650W")
function detailFor(slot, product) {
  const s = (name) => spec(product, name);
  switch (slot) {
    case "cpu":
      return s("Socket");
    case "motherboard":
      return s("Form Factor");
    case "ram":
      return [s("Capacity") && `${s("Capacity")}GB`, s("Type")].filter(Boolean).join(" ");
    case "gpu":
      return s("VRAM") && `${s("VRAM")}GB`;
    case "storage":
      if (!s("Capacity")) return "";
      return s("Capacity") >= 1000 ? `${s("Capacity") / 1000}TB` : `${s("Capacity")}GB`;
    case "psu":
      return s("Wattage") && `${s("Wattage")}W`;
    case "cooler":
      return s("Type");
    default:
      return "";
  }
}

// ---- The parts ----
// Each one draws with the stroke of its <motion.g>; fill={TINT} marks the main body.

// A fan seen from the front: ring, hub and curved blades. It spins while the PC is on.
function Fan({ cx, cy, r }) {
  const power = useContext(PowerContext);
  const reduceMotion = useReducedMotion();
  const spin = power === "on" && !reduceMotion;

  const point = (deg, dist) => {
    const a = (deg * Math.PI) / 180;
    return `${cx + Math.cos(a) * r * dist} ${cy + Math.sin(a) * r * dist}`;
  };
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} />
      {/* the blades turn around the fan's center (the ring makes the group's box centered) */}
      <motion.g
        animate={{ rotate: spin ? 360 : 0 }}
        transition={spin ? { duration: 0.8, repeat: Infinity, ease: "linear" } : { duration: 0 }}
      >
        <circle cx={cx} cy={cy} r={r} stroke="none" fill="none" />
        <circle cx={cx} cy={cy} r={r * 0.25} fill={TINT} />
        {[0, 72, 144, 216, 288].map((deg) => (
          <path
            key={deg}
            d={`M ${point(deg, 0.3)} Q ${point(deg, 0.8)} ${point(deg + 40, 0.85)}`}
            strokeWidth="0.8"
          />
        ))}
      </motion.g>
    </g>
  );
}

function Case({ product }) {
  const power = useContext(PowerContext);
  const led = power === "on" ? GREEN : power === "failed" ? RED : "transparent";

  return (
    <g>
      <rect x="6" y="6" width="308" height="348" rx="8" strokeWidth="1.6" />
      {/* glass side panel edge */}
      <rect x="12" y="12" width="270" height="336" rx="5" strokeWidth="0.6" strokeDasharray="1 3" />
      {/* front panel with intake fans */}
      <rect x="286" y="12" width="22" height="336" rx="3" fill={TINT} />
      {[70, 140, 210].map((y) => (
        <Fan key={y} cx={268} cy={y} r={16} />
      ))}
      {/* power LED on the front panel, and the RGB strip when the case has it */}
      <circle cx="297" cy="24" r="3" fill={led} />
      {hasRgb(product) && <RgbStrip x="290" y="40" width="3" height="290" rx="1.5" />}
      {/* rear exhaust fan */}
      <Fan cx={22} cy={40} r={10} />
      {/* PSU shroud */}
      <line x1="6" y1="270" x2="286" y2="270" />
      {/* top vents */}
      {[60, 80, 100, 120, 140, 160, 180, 200].map((x) => (
        <line key={x} x1={x} y1="9" x2={x + 12} y2="9" strokeWidth="0.8" />
      ))}
      {/* feet */}
      <rect x="24" y="352" width="30" height="5" rx="2" />
      <rect x="250" y="352" width="30" height="5" rx="2" />
    </g>
  );
}

function Psu({ product }) {
  return (
    <g>
      <rect x="14" y="282" width="130" height="62" rx="3" fill={TINT} />
      <Fan cx={58} cy={313} r={22} />
      {/* grille */}
      {[0, 1, 2, 3].map((i) => (
        <line key={i} x1={92 + i * 10} y1="292" x2={92 + i * 10} y2="334" strokeWidth="0.6" />
      ))}
      {/* power cables going up to the board and the graphics card */}
      <path d="M 144 296 C 170 296 170 250 200 252" strokeWidth="0.8" />
      <path d="M 144 304 C 180 304 190 200 214 188" strokeWidth="0.8" />
      <text
        x="92"
        y="341"
        stroke="none"
        fill={ACCENT}
        style={{ fontFamily: FONTS.mono, fontSize: 6.5 }}
      >
        {spec(product, "Efficiency") ?? ""}
      </text>
    </g>
  );
}

function Motherboard() {
  return (
    <g>
      <rect x="30" y="26" width="196" height="226" rx="3" fill={TINT} />
      {/* rear I/O block and VRM heatsinks */}
      <rect x="30" y="32" width="14" height="66" rx="1" />
      <rect x="54" y="32" width="58" height="12" rx="2" />
      <rect x="54" y="48" width="12" height="56" rx="2" />
      {/* CPU socket */}
      <rect x="92" y="66" width="44" height="44" rx="2" strokeDasharray="2 2" />
      {/* 4 memory slots */}
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={176 + i * 9} y="38" width="5" height="88" strokeWidth="0.7" />
      ))}
      {/* PCIe x16 slot, a second slot, the M.2 slot */}
      <rect x="54" y="186" width="150" height="5" rx="1" />
      <rect x="54" y="232" width="150" height="4" rx="1" strokeWidth="0.7" />
      <rect x="118" y="196" width="50" height="9" rx="1" strokeDasharray="2 2" strokeWidth="0.7" />
      {/* chipset */}
      <rect x="186" y="200" width="22" height="22" rx="2" />
      {/* 24-pin power connector */}
      <rect x="214" y="140" width="8" height="40" rx="1" />
    </g>
  );
}

function Cooler({ product }) {
  const liquid = String(spec(product, "Type")).toLowerCase() === "liquid";

  if (liquid) {
    // pump block on the CPU, radiator with fans at the top, two tubes between them
    const fans = (spec(product, "Radiator Size") ?? 240) >= 360 ? 3 : 2;
    return (
      <g>
        <rect x="56" y="14" width={fans * 44 + 8} height="12" rx="2" fill={TINT} />
        {Array.from({ length: fans }, (_, i) => (
          <rect key={i} x={60 + i * 44} y="16" width="40" height="8" rx="1" strokeWidth="0.7" />
        ))}
        <path d="M 104 74 C 70 60 70 40 80 26" />
        <path d="M 124 74 C 150 56 150 40 140 26" />
        <circle cx="114" cy="88" r="20" fill={TINT} />
        <circle cx="114" cy="88" r="8" />
      </g>
    );
  }

  // air tower: fins seen from the side, heat pipes, and its fan in front
  const fins = Array.from({ length: 11 }, (_, i) => 84 + i * 6);
  return (
    <g>
      {fins.map((x) => (
        <line key={x} x1={x} y1="52" x2={x} y2="124" strokeWidth="0.8" />
      ))}
      <rect x="80" y="50" width="68" height="76" rx="2" />
      <path d="M 96 126 L 96 110 M 114 126 L 114 110 M 132 126 L 132 110" />
      <Fan cx={114} cy={88} r={26} />
    </g>
  );
}

function Cpu() {
  return (
    <g>
      <rect x="98" y="72" width="32" height="32" rx="2" fill={TINT} />
      <rect x="104" y="78" width="20" height="20" rx="1" strokeWidth="0.7" />
      {/* the gold triangle that shows how the CPU goes in */}
      <path d="M 99 101 L 103 101 L 99 97 Z" fill={ACCENT} stroke="none" />
    </g>
  );
}

function Ram({ product }) {
  // "2x16GB" -> 2 sticks (2nd and 4th slots, like a real dual-channel setup), otherwise 4
  const sticks = /2\s?x/i.test(product.name) ? [1, 3] : [0, 1, 2, 3];
  return (
    <g>
      {sticks.map((i) => (
        <g key={i}>
          <rect x={175 + i * 9} y="34" width="7" height="90" rx="1" fill={TINT} />
          <rect x={175 + i * 9} y="34" width="7" height="12" rx="1" />
          {hasRgb(product) && <RgbStrip x={176 + i * 9} y="35" width="5" height="3" />}
        </g>
      ))}
    </g>
  );
}

function Storage() {
  return (
    <g>
      <rect x="118" y="196" width="50" height="9" rx="1" fill={TINT} />
      <rect x="124" y="198" width="10" height="5" strokeWidth="0.6" />
      <rect x="138" y="198" width="10" height="5" strokeWidth="0.6" />
      <rect x="152" y="198" width="8" height="5" strokeWidth="0.6" />
    </g>
  );
}

function Gpu({ product }) {
  // Real length (mm) -> drawing length: a 240mm card is short, a 340mm card spans the board
  const mm = spec(product, "Length") ?? 300;
  const width = Math.min(Math.max((mm / 340) * 236, 150), 250);
  const fans = mm >= 290 ? 3 : 2;
  const gap = width / fans;

  return (
    <g>
      {/* rear bracket */}
      <rect x="16" y="150" width="6" height="40" />
      {/* card body with its fans */}
      <rect x="22" y="152" width={width} height="34" rx="4" fill={TINT} />
      {Array.from({ length: fans }, (_, i) => (
        <Fan key={i} cx={22 + gap * i + gap / 2} cy={169} r={13} />
      ))}
      {hasRgb(product) && <RgbStrip x="30" y="153" width={width - 16} height="2" />}
      {/* PCIe connector and power plug */}
      <rect x="56" y="186" width="80" height="4" />
      <rect x={22 + width - 30} y="146" width="16" height="6" rx="1" />
    </g>
  );
}
