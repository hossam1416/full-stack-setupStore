"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  ContactShadows,
  Edges,
  Environment,
  Grid,
  Lightformer,
  OrbitControls,
} from "@react-three/drei";
import { CatmullRomCurve3, Vector3 } from "three";
import { useReducedMotion } from "framer-motion";
import { Box, IconButton, Tooltip, Typography } from "@mui/material";
import { useColorScheme } from "@mui/material/styles";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";
import CloseFullscreenIcon from "@mui/icons-material/CloseFullscreen";
import theme from "@/theme/theme";

// The build in 3D: real-looking parts (metal, PCB, glass, aluminum fins) on a blue blueprint
// grid. The same props as CaseBlueprint (2D), so the page doesn't care which one is shown.
// Loaded only when the user picks 3D (next/dynamic in BuildPanel).
//   drag with the mouse   -> turn the case around (no zoom: the wheel scrolls the page)
//   a new part            -> comes down and slides into its place (CPU into the socket...)
//   a part in conflict    -> shakes and turns red (the drawing is blue, so red stands out)
//   "take apart" button   -> every part moves away from its place, then back
//   power "on"            -> boot sequence like a real PC: PSU, board, CPU and its cooler,
//                            memory, storage, case fans, graphics card fans, then the airflow
//
// Units are centimeters. The case stands on the grid: x = side to side (the glass side is +x),
// y = height, z = rear (-) to front (+). The motherboard is on the far side (x = -9) and the
// parts stick out of it towards the glass.

const CASE = { width: 21, height: 46, depth: 45 };
const BOARD_X = -9;
const BOARD_TOP = 44;
const BOARD_REAR = -20.5;

// Motherboard size per form factor: [height, width] in cm
const BOARD_SIZE = {
  "E-ATX": [30.5, 33],
  ATX: [30.5, 24.4],
  "Micro-ATX": [24.4, 24.4],
  "Mini-ITX": [17, 17],
};

// Boot sequence, like a real PC: when each part powers up, in seconds after the power button
const BOOT_DELAY = {
  psu: 0,
  motherboard: 0.4,
  cpu: 0.8,
  cooler: 1.0, // the CPU fan starts with the CPU
  ram: 1.4,
  storage: 1.7,
  case: 2.1, // then the case fans
  gpu: 2.6, // the graphics card fans last
};
const AIRFLOW_DELAY = 3;

// Where each part moves when the build is taken apart: away from its place, in its own direction
const EXPLODE = {
  case: [0, 0, 0],
  psu: [0, 0, -16],
  motherboard: [-9, 0, 0],
  cpu: [7, 0, 0],
  cooler: [18, 0, 0],
  ram: [12, 4, 0],
  storage: [7, -3, 5],
  gpu: [17, -7, 0],
};

const CAMERA = { position: [86, 33, 40], target: [0, 22, 0] };

// The blueprint blue of the 3D drawing (errors stay the theme's red)
const BLUE = { light: "#2563eb", dark: "#60a5fa" };

// Real-looking materials. `opacity` makes a material see-through (the glass panel).
// Metal needs something to reflect (the <Environment> in the canvas), otherwise it looks black.
const MATERIALS = {
  chassis: { color: "#3a4049", metalness: 0.5, roughness: 0.45 },
  pcb: { color: "#2a313b", metalness: 0.15, roughness: 0.7 },
  plastic: { color: "#2b2f36", metalness: 0.1, roughness: 0.55 },
  slot: { color: "#5d6470", metalness: 0.1, roughness: 0.5 },
  metal: { color: "#c4cbd3", metalness: 0.75, roughness: 0.28 },
  fin: { color: "#d8dde3", metalness: 0.7, roughness: 0.3 },
  gold: { color: "#d4ad55", metalness: 0.85, roughness: 0.28 },
  copper: { color: "#c98a5a", metalness: 0.85, roughness: 0.3 },
  grille: { color: "#2b2f36", metalness: 0.4, roughness: 0.6, opacity: 0.3 },
  glass: { color: "#d6e6ff", metalness: 0.1, roughness: 0.05, opacity: 0.08 },
};

// The back of the case (z), and just outside it where the ports and brackets show
const REAR = -CASE.depth / 2;
const OUTSIDE = REAR - 0.25;

// The modular sockets on the PSU's front face [x, y], where each cable plugs in
const PSU_FACE = -4.1;
const PSU_SOCKETS = {
  board: [-5.2, 6.2], // 24-pin
  cpu: [-5.2, 3.6], // 8-pin
  gpu: [-1, 6.2],
  gpu2: [-1, 3.6],
  sata: [3.2, 6.2],
  sata2: [3.2, 3.6],
};

// The case is drawn in its own color (the "Color" spec)
const CASE_COLORS = { White: "#e9ebee", Grey: "#8b929c", Black: "#3a4049" };

const spec = (product, name) => product?.specs?.[name];
const mm = (product, name, fallback) => (Number(spec(product, name)) || fallback) / 10;
const add = (a, b) => a.map((v, i) => v + b[i]);

// Where the parts sit on the board, from its size
function boardLayout(board) {
  const [height, width] = BOARD_SIZE[spec(board, "Form Factor")] ?? BOARD_SIZE.ATX;
  const small = width < 20; // Mini-ITX: 2 memory slots, everything closer together
  const socket = [BOARD_X + 0.3, BOARD_TOP - 8, BOARD_REAR + (small ? 6.3 : 9)];
  const firstDimm = socket[2] + (small ? 4.8 : 6.5);
  return {
    height,
    width,
    center: [BOARD_X, BOARD_TOP - height / 2, BOARD_REAR + width / 2],
    socket,
    pcieY: BOARD_TOP - Math.min(18, height - 2), // the first PCIe x16 slot
    dimms: small ? 2 : 4,
    dimmZ: (i) => firstDimm + i * 0.75,
  };
}

// The graphics card's size, from its specs (cm). Real cards differ in three ways:
//   length    from "Length"                                     (19 cm budget ... 34 cm flagship)
//   tall      how far it sticks out of the board, longer cards are taller
//   thick     how many slots it takes, from its power draw: 2, 2.5 or 3 slots
function gpuShape(product, layout) {
  const length = mm(product, "Length", 300);
  const power = Number(spec(product, "Power Consumption")) || 200;
  const tall = length < 22 ? 10.5 : length < 28 ? 11.8 : 13.5;
  const thick = power >= 300 ? 6 : power >= 200 ? 5 : 4;
  const top = layout.pcieY + 0.6; // the backplate, just above the slot
  const fans = length < 24 ? 2 : 3;
  return {
    length,
    power,
    tall,
    thick,
    top,
    fans,
    fanSize: Math.min(tall - 1.2, length / fans - 0.6),
    x: BOARD_X + 0.4 + tall / 2,
    y: top - thick / 2,
    z: BOARD_REAR - 1 + length / 2,
    front: BOARD_REAR - 1 + length,
  };
}

// The middle of each part (where its status light goes)
function centerOf(slot, parts, layout) {
  const { socket, pcieY, center } = layout;
  const gpu = gpuShape(parts.gpu, layout);
  const points = {
    psu: [-1.5, 4.6, -13.5],
    motherboard: center,
    cpu: socket,
    cooler: [BOARD_X + 8, socket[1], socket[2]],
    ram: [BOARD_X + 1.8, socket[1], socket[2] + 7.6],
    storage: [BOARD_X + 0.4, pcieY + 3.5, BOARD_REAR + 11],
    gpu: [gpu.x, gpu.y, gpu.z],
  };
  return points[slot];
}

// The colors for the current light / dark mode (WebGL can't read CSS variables)
function useColors() {
  const { mode, systemMode } = useColorScheme();
  const scheme = (mode === "system" ? systemMode : mode) ?? "light";
  const { palette } = theme.colorSchemes[scheme] ?? theme.colorSchemes.light;
  return {
    accent: BLUE[scheme] ?? BLUE.light,
    line: palette.divider,
    error: palette.error.main,
    success: palette.success.main,
  };
}

export default function CaseBlueprint3D({ parts, power = "off", draggingSlot, conflicts = [] }) {
  const colors = useColors();
  const still = useReducedMotion();
  const [exploded, setExploded] = useState(false);
  const layout = boardLayout(parts.motherboard);

  // When the boot started (performance.now()), or null when the PC is off
  const bootStartRef = useRef(null);
  useEffect(() => {
    bootStartRef.current = power === "on" ? performance.now() : null;
  }, [power]);

  return (
    <Box
      sx={{
        position: "relative",
        height: 300,
        width: "100%",
        cursor: "grab",
        "&:active": { cursor: "grabbing" },
      }}
      aria-label="Your build in 3D: drag to turn it"
    >
      <Canvas
        shadows
        camera={{ position: CAMERA.position, fov: 32 }}
        dpr={[1, 2]}
        fallback={<NoWebGl />}
      >
        {/* soft light all around, a key light through the glass (it casts the shadows inside
            the case: the graphics card on the shroud, the cooler on the board...), a fill light */}
        <hemisphereLight args={["#ffffff", "#8a93a3", 1.1]} />
        <directionalLight
          position={[60, 40, 22]}
          intensity={2}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-camera-left={-40}
          shadow-camera-right={40}
          shadow-camera-top={40}
          shadow-camera-bottom={-40}
          shadow-camera-near={10}
          shadow-camera-far={160}
        />
        <directionalLight position={[-40, 25, -35]} intensity={0.6} />
        {/* what the metal reflects: a few soft light panels (made here, nothing downloaded) */}
        <Environment resolution={128}>
          <Lightformer
            intensity={2}
            position={[0, 30, 0]}
            rotation-x={Math.PI / 2}
            scale={[60, 60, 1]}
          />
          <Lightformer
            intensity={1.5}
            position={[40, 10, 0]}
            rotation-y={-Math.PI / 2}
            scale={[40, 30, 1]}
          />
          <Lightformer intensity={1} position={[0, 10, 40]} scale={[40, 20, 1]} />
          <Lightformer
            intensity={0.6}
            position={[-40, 10, 0]}
            rotation-y={Math.PI / 2}
            scale={[40, 30, 1]}
          />
        </Environment>

        <OrbitControls
          makeDefault
          target={CAMERA.target}
          enablePan={false}
          enableZoom={false}
          enableDamping
          maxPolarAngle={Math.PI / 2}
        />
        <ContactShadows position={[0, 0.02, 0]} scale={80} blur={2.5} far={20} opacity={0.45} />
        <Grid
          infiniteGrid
          cellSize={2}
          sectionSize={10}
          cellColor={colors.line}
          sectionColor={colors.accent}
          sectionThickness={0.6}
          fadeDistance={140}
        />
        <Scene
          parts={parts}
          layout={layout}
          power={power}
          bootStartRef={bootStartRef}
          exploded={exploded}
          draggingSlot={draggingSlot}
          conflicts={conflicts}
          colors={colors}
          still={still}
        />
      </Canvas>

      <Controls exploded={exploded} onExplode={() => setExploded((e) => !e)} />
    </Box>
  );
}

function NoWebGl() {
  return (
    <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>
      3D needs WebGL, which this browser doesn&apos;t support. Switch back to 2D.
    </Typography>
  );
}

// The small buttons in the corner of the drawing
function Controls({ exploded, onExplode }) {
  const buttons = [
    {
      label: exploded ? "Put back together" : "Take apart",
      icon: exploded ? (
        <CloseFullscreenIcon fontSize="small" />
      ) : (
        <OpenInFullIcon fontSize="small" />
      ),
      onClick: onExplode,
      active: exploded,
    },
  ];

  return (
    <Box sx={{ position: "absolute", top: 6, right: 6, display: "flex", gap: 0.5 }}>
      {buttons.map((button) => (
        <Tooltip key={button.label} title={button.label}>
          <IconButton
            size="small"
            onClick={button.onClick}
            aria-label={button.label}
            aria-pressed={button.active}
            sx={{
              border: 1,
              borderColor: button.active ? "primary.main" : "divider",
              bgcolor: "background.paper",
              color: button.active ? "primary.main" : "text.secondary",
              "&:hover": { bgcolor: "background.paper", color: "primary.main" },
            }}
          >
            {button.icon}
          </IconButton>
        </Tooltip>
      ))}
    </Box>
  );
}

// Has the part powered up yet? (boot started and its turn has come)
const poweredUp = (bootStartRef, delay) =>
  bootStartRef.current !== null && performance.now() - bootStartRef.current >= delay * 1000;

// ---- The scene: one Part per slot, in assembly order ----

function Scene({
  parts,
  layout,
  power,
  bootStartRef,
  exploded,
  draggingSlot,
  conflicts,
  colors,
  still,
}) {
  const on = power === "on";

  // Everything a part needs to draw itself
  const part = (slot) => ({
    slot,
    product: parts[slot],
    layout,
    colors,
    still,
    exploded,
    // fans spin once the part's turn in the boot sequence has come
    boot: on && !still ? { startRef: bootStartRef, delay: BOOT_DELAY[slot] } : null,
    conflict: conflicts.includes(slot),
    target: draggingSlot === slot,
  });

  return (
    <group>
      <CasePart {...part("case")} parts={parts} failed={power === "failed"} on={on} />
      <PsuPart {...part("psu")} />
      <BoardPart {...part("motherboard")} />
      <CpuPart {...part("cpu")} />
      <CoolerPart {...part("cooler")} />
      <RamPart {...part("ram")} />
      <StoragePart {...part("storage")} />
      <GpuPart {...part("gpu")} />

      {/* one light per part: grey when off, green once it has powered up, red in conflict */}
      {Object.keys(BOOT_DELAY)
        .filter((slot) => slot !== "case" && parts[slot])
        .map((slot) => (
          <StatusLed
            key={slot}
            // follows its part when the build is taken apart
            position={add(centerOf(slot, parts, layout), exploded ? EXPLODE[slot] : [0, 0, 0])}
            bootStartRef={on ? bootStartRef : null}
            delay={BOOT_DELAY[slot]}
            conflict={conflicts.includes(slot)}
            colors={colors}
          />
        ))}

      {/* power cables from the PSU, hidden while the build is taken apart */}
      {parts.psu && !exploded && <Cables parts={parts} layout={layout} />}

      {on && parts.case && !still && <Airflow color={colors.accent} bootStartRef={bootStartRef} />}
    </group>
  );
}

// The PSU's cables, each only when both ends are there: the 24-pin to the board's front edge,
// the 8-pin over the board's top edge (it runs down behind the board), and the graphics
// card's power cables down in front of the card. Under the PSU shroud they all turn back
// and plug into their sockets on the PSU's front face.
function Cables({ parts, layout }) {
  const x = BOARD_X;
  const { socket, width } = layout;
  const front = BOARD_REAR + width;
  const routes = [];
  // the last bend under the shroud, then straight into the socket
  const intoPsu = (name) => {
    const [sx, sy] = PSU_SOCKETS[name];
    return [
      [sx, sy, PSU_FACE + 1.7],
      [sx, sy, PSU_FACE],
    ];
  };

  if (parts.motherboard) {
    routes.push([
      [x + 1.5, socket[1] - 2, front - 0.8],
      [x + 3, socket[1] - 2, front + 1.2],
      [x + 3.2, 16, front + 2],
      [x + 3.2, 9.6, front + 2],
      [x + 3.4, 7.4, Math.max(front + 1.4, PSU_FACE + 3.4)],
      ...intoPsu("board"),
    ]);
    routes.push([
      [x + 0.6, BOARD_TOP - 0.2, BOARD_REAR + 4],
      [x + 0.6, BOARD_TOP + 0.9, BOARD_REAR + 4],
      [x - 0.6, BOARD_TOP + 0.9, BOARD_REAR + 4],
      [x - 1, BOARD_TOP - 6, BOARD_REAR + 4],
      [x - 1, 9, BOARD_REAR + 6],
      [x - 0.8, 5, PSU_FACE + 2.4],
      ...intoPsu("cpu"),
    ]);
  }
  if (parts.gpu) {
    const g = gpuShape(parts.gpu, layout);
    const side = g.x + g.tall / 2 - 0.8;
    // one cable per power plug on the card (two on power-hungry cards)
    const plugs = g.power >= 250 ? ["gpu", "gpu2"] : ["gpu"];
    plugs.forEach((name, i) => {
      const plug = g.front - 5 - i * 2.4;
      const down = g.front + 2.5 + i * 1.2;
      routes.push([
        [side, g.top + 0.9, plug],
        [side, g.top + 2.4 + i * 0.6, plug + 3.5],
        [side, g.top, down],
        [side - 0.5, 9.6, down],
        [side - 1, 7.2, Math.max(down - 0.6, PSU_FACE + 3.4)],
        ...intoPsu(name),
      ]);
    });
  }

  return routes.map((points, i) => <Cable key={i} points={points} />);
}

// A sleeved cable bundle along a smooth curve through `points`
function Cable({ points }) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
  return (
    <mesh castShadow receiveShadow>
      <tubeGeometry args={[curve, 48, 0.55, 10, false]} />
      <meshStandardMaterial color="#1b1e23" metalness={0.1} roughness={0.75} />
    </mesh>
  );
}

// A part slot: the empty outline when nothing is chosen (lit up while a card of this slot
// is dragged), else the part, arriving from `from`, moving away when the build is taken apart,
// and shaking (red) while in conflict.
// `children(look)` draws the part; look = { error, accent, errorColor } for the materials.
function Part({ slot, product, target, conflict, colors, still, exploded, from, ghost, children }) {
  if (!product) {
    return <group>{ghost(target ? colors.accent : colors.line, target)}</group>;
  }

  const look = { error: conflict, accent: colors.accent, errorColor: colors.error };
  return (
    <group>
      <Arrive key={product._id} from={from} still={still}>
        <Explode offset={EXPLODE[slot]} active={exploded} still={still}>
          <Shake active={conflict && !still}>{children(look)}</Shake>
        </Explode>
      </Arrive>
    </group>
  );
}

// ---- Building blocks ----

// A solid box in a real material (see MATERIALS). In conflict it glows red.
// `edges` adds thin blue outlines, the blueprint touch. `color` replaces the material's color.
// `noShadow`: lets the light through (the case's top panel would darken everything inside).
function Solid({
  size,
  position,
  rotation,
  kind = "plastic",
  color,
  look,
  edges = false,
  noShadow = false,
}) {
  const material = MATERIALS[kind];
  const red = look?.error && kind !== "glass";
  return (
    <mesh
      position={position}
      rotation={rotation}
      castShadow={!material.opacity && !noShadow}
      receiveShadow
    >
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={red ? look.errorColor : (color ?? material.color)}
        metalness={material.metalness}
        roughness={material.roughness}
        transparent={Boolean(material.opacity)}
        opacity={material.opacity ?? 1}
        depthWrite={!material.opacity}
        emissive={red ? look.errorColor : "#000000"}
        emissiveIntensity={red ? 0.35 : 0}
      />
      {edges && <Edges color={red ? look.errorColor : look.accent} />}
    </mesh>
  );
}

// The outline of an empty slot: blueprint edges with a faint fill (stronger while a card
// of this slot is dragged over the drawing)
function Outline({ size, position, color, lit }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshBasicMaterial color={color} transparent opacity={lit ? 0.15 : 0.03} depthWrite={false} />
      <Edges color={color} />
    </mesh>
  );
}

// A round thing (pump, heat pipe, hub). Cylinders stand on y by default; `axis` turns them.
const AXIS_ROTATION = { x: [0, 0, Math.PI / 2], y: [0, 0, 0], z: [Math.PI / 2, 0, 0] };

function Round({ radius, length, position, axis = "y", kind = "metal", color, look }) {
  const material = MATERIALS[kind];
  const red = look?.error;
  return (
    <mesh position={position} rotation={AXIS_ROTATION[axis]} castShadow receiveShadow>
      <cylinderGeometry args={[radius, radius, length, 24]} />
      <meshStandardMaterial
        color={red ? look.errorColor : (color ?? material.color)}
        metalness={material.metalness}
        roughness={material.roughness}
        emissive={red ? look.errorColor : "#000000"}
        emissiveIntensity={red ? 0.35 : 0}
      />
    </mesh>
  );
}

// A case fan: square frame, round shroud, 7 angled blades and a lit hub.
// `axis`: the direction the air goes through it. It spins up once its part has powered up
// (boot = { startRef, delay }, null = off) and spins down smoothly when it stops.
const FAN_FACING = { x: [0, Math.PI / 2, 0], y: [Math.PI / 2, 0, 0], z: [0, 0, 0] };

function Fan({ position, size = 12, axis = "z", color, look, boot }) {
  const rotor = useRef();
  const speed = useRef(0);
  useFrame((_, delta) => {
    if (!rotor.current) return;
    const wanted = boot && poweredUp(boot.startRef, boot.delay) ? 16 : 0;
    speed.current += (wanted - speed.current) * Math.min(1, delta * 2.5);
    rotor.current.rotation.z += delta * speed.current;
  });

  const bar = size * 0.08;
  const depth = 2.5;
  const half = size / 2 - bar / 2;
  const red = look?.error;

  return (
    <group position={position} rotation={FAN_FACING[axis]}>
      {/* square frame (in the case's color when it's a case fan) */}
      {[
        [
          [size, bar, depth],
          [0, half, 0],
        ],
        [
          [size, bar, depth],
          [0, -half, 0],
        ],
        [
          [bar, size, depth],
          [half, 0, 0],
        ],
        [
          [bar, size, depth],
          [-half, 0, 0],
        ],
      ].map(([box, at], i) => (
        <Solid key={i} size={box} position={at} kind="plastic" color={color} look={look} />
      ))}
      {/* round shroud around the blades */}
      <mesh>
        <torusGeometry args={[size * 0.45, size * 0.025, 8, 40]} />
        <meshStandardMaterial color="#20242a" metalness={0.3} roughness={0.6} />
      </mesh>
      <group ref={rotor}>
        {/* hub with a lit ring (blue, red in conflict) */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[size * 0.16, size * 0.16, depth * 0.8, 24]} />
          <meshStandardMaterial color="#22262c" metalness={0.4} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, depth * 0.41]}>
          <torusGeometry args={[size * 0.11, size * 0.015, 8, 24]} />
          <meshBasicMaterial color={red ? look.errorColor : look.accent} />
        </mesh>
        {/* angled blades */}
        {Array.from({ length: 7 }, (_, i) => {
          const angle = (i / 7) * Math.PI * 2;
          return (
            <group key={i} rotation={[0, 0, angle]}>
              <mesh position={[size * 0.3, 0, 0]} rotation={[0.55, 0, 0]}>
                <boxGeometry args={[size * 0.26, size * 0.13, 0.1]} />
                <meshStandardMaterial
                  color={red ? look.errorColor : (color ?? "#3a3f47")}
                  metalness={0.2}
                  roughness={0.55}
                  transparent
                  opacity={0.92}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

// A small light on a part, in front of it towards the glass
function StatusLed({ position, bootStartRef, delay, conflict, colors }) {
  const mesh = useRef();
  useFrame(() => {
    if (!mesh.current) return;
    const color = conflict
      ? colors.error
      : bootStartRef && poweredUp(bootStartRef, delay)
        ? colors.success
        : colors.line;
    mesh.current.material.color.set(color);
  });
  return (
    <mesh ref={mesh} position={add(position, [3, 2.5, 0])}>
      <sphereGeometry args={[0.45, 12, 12]} />
      <meshBasicMaterial color={colors.line} />
    </mesh>
  );
}

// Moves its children from `from` (an offset) to their place, easing in, when it appears.
// A new product remounts it (key), so a changed part comes in again.
function Arrive({ from, still, children }) {
  const group = useRef();
  const zero = useMemo(() => new Vector3(), []);

  useLayoutEffect(() => {
    if (!still) group.current.position.set(...from);
    // only when it appears: `from` is a new array on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still]);

  useFrame((_, delta) => {
    group.current?.position.lerp(zero, 1 - Math.exp(-delta * 7));
  });

  return <group ref={group}>{children}</group>;
}

// Moves its children to `offset` while `active` (taken apart), back to 0 otherwise
function Explode({ offset, active, still, children }) {
  const group = useRef();
  const goal = useMemo(() => new Vector3(), []);
  useFrame((_, delta) => {
    if (!group.current) return;
    goal.set(...(active ? offset : [0, 0, 0]));
    group.current.position.lerp(goal, still ? 1 : 1 - Math.exp(-delta * 5));
  });
  return <group ref={group}>{children}</group>;
}

// Shakes its children side to side while `active`
function Shake({ active, children }) {
  const group = useRef();
  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.getElapsedTime();
    group.current.position.z = active ? Math.sin(t * 45) * 0.35 : 0;
    group.current.position.y = active ? Math.cos(t * 37) * 0.15 : 0;
  });
  return <group ref={group}>{children}</group>;
}

// Air going in through the front fans and out at the back: short blue lines moving front to
// back, starting once every part has powered up
const STREAKS = Array.from({ length: 18 }, (_, i) => ({
  y: 13 + (i % 6) * 5.2,
  x: -5 + ((i * 7) % 5) * 2.6,
  offset: (i * 0.37) % 1,
}));

function Airflow({ color, bootStartRef }) {
  const lines = useRef([]);
  useFrame(({ clock }) => {
    const flowing = poweredUp(bootStartRef, AIRFLOW_DELAY);
    const t = clock.getElapsedTime();
    STREAKS.forEach((streak, i) => {
      const mesh = lines.current[i];
      if (!mesh) return;
      const progress = (t * 0.45 + streak.offset) % 1; // 0 = front, 1 = back
      mesh.position.z = 20 - progress * 40;
      mesh.material.opacity = flowing ? Math.sin(progress * Math.PI) * 0.7 : 0;
    });
  });

  return STREAKS.map((streak, i) => (
    <mesh key={i} ref={(m) => (lines.current[i] = m)} position={[streak.x, streak.y, 0]}>
      <boxGeometry args={[0.12, 0.12, 3.5]} />
      <meshBasicMaterial color={color} transparent opacity={0} depthWrite={false} />
    </mesh>
  ));
}

// ---- Ports at the back ----

// One port's face, on the back of the case (facing -z). x is across, y is up.
//   usb2 / usb3   metal shell, black or blue tongue       usbc   small metal oval
//   hdmi / dp     metal shells                            lan    square with two LEDs
//   audio-<color> round jack                              antenna gold screw (WiFi)
const AUDIO = { blue: "#3b82f6", green: "#22c55e", pink: "#ec4899", orange: "#f97316" };

function IoPort({ type, position, look }) {
  const at = (dx, dy, dz = 0) => add(position, [dx, dy, dz]);
  if (type.startsWith("audio")) {
    const color = AUDIO[type.split("-")[1]];
    return (
      <group>
        <Round
          radius={0.32}
          length={0.12}
          position={position}
          axis="z"
          kind="plastic"
          color={color}
          look={look}
        />
        <Round
          radius={0.14}
          length={0.14}
          position={at(0, 0, -0.02)}
          axis="z"
          kind="plastic"
          color="#0d0f12"
          look={look}
        />
      </group>
    );
  }
  if (type === "antenna") {
    return (
      <Round
        radius={0.3}
        length={0.6}
        position={at(0, 0, -0.25)}
        axis="z"
        kind="gold"
        look={look}
      />
    );
  }
  if (type === "lan") {
    return (
      <group>
        <Solid size={[1.6, 1.3, 0.1]} position={position} kind="metal" look={look} />
        <Solid
          size={[1.2, 0.9, 0.05]}
          position={at(0, -0.1, -0.06)}
          kind="plastic"
          color="#0d0f12"
          look={look}
        />
        {[-0.55, 0.55].map((dx) => (
          <mesh key={dx} position={at(dx, 0.5, -0.08)}>
            <boxGeometry args={[0.25, 0.15, 0.05]} />
            <meshBasicMaterial color={dx < 0 ? "#22c55e" : "#f59e0b"} />
          </mesh>
        ))}
      </group>
    );
  }
  const shell = {
    usb2: [1.3, 0.55],
    usb3: [1.3, 0.55],
    usbc: [0.9, 0.35],
    hdmi: [1.5, 0.55],
    dp: [1.6, 0.6],
  }[type];
  const tongue = { usb2: "#16191e", usb3: "#2563eb" }[type];
  return (
    <group>
      <Solid size={[...shell, 0.1]} position={position} kind="metal" look={look} />
      <Solid
        size={[shell[0] - 0.2, shell[1] - 0.2, 0.05]}
        position={at(0, 0, -0.06)}
        kind="plastic"
        color="#0d0f12"
        look={look}
      />
      {tongue && (
        <Solid
          size={[shell[0] - 0.35, 0.12, 0.06]}
          position={at(0, 0.05, -0.08)}
          kind="plastic"
          color={tongue}
          look={look}
        />
      )}
    </group>
  );
}

// The board's rear I/O panel: a metal plate with the ports, top to bottom like a real board.
// Each row: [distance from the top, [type, distance from the board]...]
const IO_ROWS = [
  [
    1.2,
    [
      ["usb2", 1.2],
      ["usb2", 3.1],
    ],
  ],
  [
    2.1,
    [
      ["usb2", 1.2],
      ["usb2", 3.1],
    ],
  ],
  [
    3.4,
    [
      ["hdmi", 1.2],
      ["dp", 3.1],
    ],
  ],
  [
    4.8,
    [
      ["usb3", 1.2],
      ["usb3", 3.1],
    ],
  ],
  [
    5.7,
    [
      ["usb3", 1.2],
      ["usb3", 3.1],
    ],
  ],
  [
    7.3,
    [
      ["lan", 1.3],
      ["usbc", 3.2],
    ],
  ],
  [
    10.4,
    [
      ["audio-blue", 1],
      ["audio-green", 2.2],
      ["audio-pink", 3.4],
    ],
  ],
  [
    11.4,
    [
      ["audio-orange", 1],
      ["audio-blue", 2.2],
      ["audio-green", 3.4],
    ],
  ],
];

function BoardIo({ wifi, look }) {
  const top = BOARD_TOP - 0.6;
  const rows = wifi
    ? [
        ...IO_ROWS,
        [
          8.8,
          [
            ["antenna", 1.3],
            ["antenna", 3.2],
          ],
        ],
      ]
    : IO_ROWS;
  return (
    <group>
      {/* the connectors' bodies, from the board's edge to the back of the case */}
      <Solid
        size={[3.8, 13, BOARD_REAR - OUTSIDE]}
        position={[BOARD_X + 2.6, top - 6.8, (BOARD_REAR + OUTSIDE) / 2]}
        kind="plastic"
        look={look}
      />
      <Solid
        size={[4.4, 15.9, 0.08]}
        position={[BOARD_X + 2.6, top - 7.95, OUTSIDE + 0.05]}
        kind="metal"
        look={look}
      />
      {rows.flatMap(([down, ports]) =>
        ports.map(([type, out]) => (
          <IoPort
            key={`${down}${out}`}
            type={type}
            position={[BOARD_X + 0.4 + out, top - down, OUTSIDE]}
            look={look}
          />
        )),
      )}
    </group>
  );
}

// ---- The parts ----
// `children(look)` draws the chosen part; `ghost(color, lit)` the empty outline.

function CasePart({ parts, failed, on, ...props }) {
  const { colors, boot, product, layout } = props;
  const { width: w, height: h, depth: d } = CASE;
  const t = 0.3; // panel thickness
  const paint = CASE_COLORS[spec(product, "Color")] ?? CASE_COLORS.Black;
  const white = paint === CASE_COLORS.White;

  // 7 expansion slot covers from the first PCIe slot down; the graphics card's own bracket
  // takes the place of the ones it covers
  const gpu = parts.gpu && gpuShape(parts.gpu, layout);
  const covers = Array.from({ length: 7 }, (_, i) => layout.pcieY - 0.3 - i * 2.03).filter(
    (y) => !gpu || y > gpu.top + 0.8 || y < gpu.top - gpu.thick - 0.8,
  );

  return (
    <Part
      {...props}
      from={[0, 18, 0]}
      ghost={(color, lit) => (
        <Outline size={[w, h, d]} position={[0, h / 2, 0]} color={color} lit={lit} />
      )}
    >
      {(look) => {
        // a case that failed to start shows red like a part in conflict
        const caseLook = failed ? { ...look, error: true } : look;
        return (
          <group>
            {/* steel panels: back side (behind the board), top, bottom, rear; glass on +x */}
            <Solid
              size={[t, h, d]}
              position={[-w / 2, h / 2, 0]}
              kind="chassis"
              color={paint}
              look={caseLook}
            />
            {/* the inner wall behind the board: a bit lighter, so a black board stands out */}
            <Solid
              size={[0.05, h - 12, d - 2]}
              position={[-w / 2 + t, h / 2 + 5, 0]}
              kind="chassis"
              color={white ? "#f4f5f7" : "#525a66"}
              look={caseLook}
            />
            <Solid
              size={[w, t, d]}
              position={[0, h - t / 2, 0]}
              kind="chassis"
              color={paint}
              look={caseLook}
              edges
              noShadow
            />
            <Solid
              size={[w, t, d]}
              position={[0, t / 2 + 1, 0]}
              kind="chassis"
              color={paint}
              look={caseLook}
              edges
            />
            {/* rear panel, with an opening at the bottom for the back of the PSU */}
            <Solid
              size={[w, h - 9.5, t]}
              position={[0, 9.5 + (h - 9.5) / 2, REAR]}
              kind="chassis"
              color={paint}
              look={caseLook}
            />
            <Solid
              size={[1.3, 9.5, t]}
              position={[-w / 2 + 0.65, 4.75, REAR]}
              kind="chassis"
              color={paint}
              look={caseLook}
            />
            <Solid
              size={[4.3, 9.5, t]}
              position={[w / 2 - 2.15, 4.75, REAR]}
              kind="chassis"
              color={paint}
              look={caseLook}
            />
            {/* top dust filter: thin slats */}
            {Array.from({ length: 9 }, (_, i) => (
              <Solid
                key={`vent${i}`}
                size={[w - 6, 0.1, 0.5]}
                position={[0, h + 0.05, -d / 2 + 8 + i * 1.6]}
                kind="plastic"
                look={caseLook}
                noShadow
              />
            ))}
            <Solid
              size={[t, h, d]}
              position={[w / 2, h / 2, 0]}
              kind="glass"
              look={caseLook}
              edges
            />
            {/* mesh front panel, in front of the intake fans */}
            <Solid
              size={[w, h, t]}
              position={[0, h / 2, d / 2]}
              kind="grille"
              look={caseLook}
              edges
            />
            {/* rear: the dark cutout where the board's I/O panel shows */}
            <Solid
              size={[4.8, 16.4, 0.05]}
              position={[BOARD_X + 2.6, BOARD_TOP - 8.6, REAR - 0.17]}
              kind="plastic"
              look={caseLook}
            />
            {/* exhaust vent over the rear fan: slots */}
            {Array.from({ length: 8 }, (_, i) => (
              <Solid
                key={`slot${i}`}
                size={[9, 0.45, 0.06]}
                position={[1.6, 32.3 + i * 1.35, REAR - 0.17]}
                kind="plastic"
                look={caseLook}
              />
            ))}
            {/* expansion slot covers, each held by a thumbscrew, with vents between them */}
            {covers.map((y) => (
              <group key={`cover${y}`}>
                <Solid
                  size={[11.5, 1.7, 0.12]}
                  position={[BOARD_X + 6.6, y, OUTSIDE + 0.05]}
                  kind="metal"
                  color={white ? "#f1f2f4" : undefined}
                  look={caseLook}
                />
                <Solid
                  size={[8, 0.35, 0.05]}
                  position={[BOARD_X + 7.4, y, OUTSIDE - 0.02]}
                  kind="plastic"
                  look={caseLook}
                />
              </group>
            ))}
            {Array.from({ length: 7 }, (_, i) => (
              <Round
                key={`screw${i}`}
                radius={0.35}
                length={0.5}
                position={[BOARD_X + 0.3, layout.pcieY - 0.3 - i * 2.03, OUTSIDE - 0.1]}
                axis="z"
                kind="metal"
                look={caseLook}
              />
            ))}
            {/* thumbscrews holding the side panels */}
            {[-1, 1].flatMap((side) =>
              [12, 42].map((y) => (
                <Round
                  key={`thumb${side}${y}`}
                  radius={0.5}
                  length={0.7}
                  position={[side * (w / 2 - 0.8), y, OUTSIDE - 0.15]}
                  axis="z"
                  kind="metal"
                  look={caseLook}
                />
              )),
            )}
            {/* PSU shroud */}
            <Solid
              size={[w - t * 2, t, d - t * 2]}
              position={[0, 9.5, 0]}
              kind="chassis"
              color={paint}
              look={caseLook}
            />
            <Solid
              size={[t, 8.5, d - t * 2]}
              position={[w / 2 - t * 1.5, 5.3, 0]}
              kind="chassis"
              color={paint}
              look={caseLook}
            />
            {/* feet */}
            {[-1, 1].flatMap((sx) =>
              [-1, 1].map((sz) => (
                <Round
                  key={`${sx}${sz}`}
                  radius={1.4}
                  length={1}
                  position={[sx * (w / 2 - 2.5), 0.5, sz * (d / 2 - 4)]}
                  kind="plastic"
                  look={caseLook}
                />
              )),
            )}
            {/* front intake fans and the rear exhaust fan */}
            {[16, 28, 40].map((y) => (
              <Fan
                key={y}
                position={[0, y, d / 2 - 1.8]}
                size={12}
                color={white ? paint : undefined}
                look={caseLook}
                boot={boot}
              />
            ))}
            <Fan
              position={[1.6, 37, -d / 2 + 1.6]}
              size={12}
              color={white ? paint : undefined}
              look={caseLook}
              boot={boot}
            />
            {/* power button with its LED: green when running, red when it failed to start */}
            <mesh position={[w / 2 - 3, h + 0.05, d / 2 - 3]}>
              <cylinderGeometry args={[0.8, 0.8, 0.3, 24]} />
              <meshBasicMaterial
                color={failed ? colors.error : on ? colors.success : colors.line}
              />
            </mesh>
          </group>
        );
      }}
    </Part>
  );
}

function PsuPart(props) {
  const size = [15, 8.6, 18];
  const position = [-1.5, 4.9, -13.5];
  return (
    <Part
      {...props}
      from={[0, 0, -18]}
      ghost={(color, lit) => <Outline size={size} position={position} color={color} lit={lit} />}
    >
      {(look) => (
        <group>
          <Solid size={size} position={position} kind="chassis" look={look} edges />
          {/* fan grille underneath, modular sockets at the front, switch at the back */}
          <Fan position={[-1.5, 0.75, -13.5]} size={12} axis="y" look={look} boot={props.boot} />
          <Solid size={[11, 5, 0.3]} position={[-1.5, 4.9, -4.3]} kind="plastic" look={look} />
          {Object.entries(PSU_SOCKETS).map(([name, [sx, sy]]) => (
            <Solid
              key={name}
              size={[name === "board" ? 3 : 2.2, 1.2, 0.2]}
              position={[sx, sy, PSU_FACE - 0.05]}
              kind="slot"
              look={look}
            />
          ))}
          {/* the back, seen from behind the case: honeycomb grille, power socket, switch */}
          {Array.from({ length: 5 }, (_, row) =>
            Array.from({ length: 6 }, (_, col) => (
              <Round
                key={`hole${row}${col}`}
                radius={0.42}
                length={0.1}
                position={[-7.6 + col * 1.1 + (row % 2) * 0.55, 1.9 + row * 1.15, REAR - 0.05]}
                axis="z"
                kind="plastic"
                look={look}
              />
            )),
          )}
          <Solid
            size={[2.8, 2, 0.2]}
            position={[1.6, 6.2, REAR - 0.1]}
            kind="plastic"
            look={look}
          />
          {[-0.7, 0, 0.7].map((dx) => (
            <Solid
              key={`pin${dx}`}
              size={[0.25, 0.6, 0.1]}
              position={[1.6 + dx, 6 + (dx === 0 ? 0.35 : 0), REAR - 0.2]}
              kind="metal"
              look={look}
            />
          ))}
          <Solid
            size={[1, 1.6, 0.3]}
            position={[4.4, 6.2, REAR - 0.15]}
            kind="plastic"
            look={look}
          />
          <Solid size={[0.8, 0.6, 0.1]} position={[4.4, 6.5, REAR - 0.3]} kind="slot" look={look} />
        </group>
      )}
    </Part>
  );
}

function BoardPart(props) {
  const { layout } = props;
  const { center, height, width, socket, pcieY } = layout;
  const top = BOARD_TOP;
  const bottom = BOARD_TOP - height;
  const rear = BOARD_REAR;
  const front = rear + width;
  const x = BOARD_X; // the board's surface is at x + 0.1, parts stick out towards +x
  const dimm = layout.dimmZ;
  // a second x16 slot and a small x1 slot under the first one, when the board is tall enough
  const lowerSlots = [pcieY - 4, pcieY - 8].filter((y) => y > bottom + 2);

  return (
    <Part
      {...props}
      from={[14, 10, 0]}
      ghost={(color, lit) => (
        <Outline size={[0.25, height, width]} position={center} color={color} lit={lit} />
      )}
    >
      {(look) => (
        <group>
          <Solid size={[0.2, height, width]} position={center} kind="pcb" look={look} edges />

          {/* mounting screws in the corners */}
          {[
            [top - 0.8, rear + 0.8],
            [top - 0.8, front - 0.8],
            [bottom + 0.8, rear + 0.8],
            [bottom + 0.8, front - 0.8],
          ].map(([y, z]) => (
            <Round
              key={`${y}${z}`}
              radius={0.35}
              length={0.2}
              position={[x + 0.2, y, z]}
              axis="x"
              kind="gold"
              look={look}
            />
          ))}

          {/* the rear I/O panel, seen from behind the case */}
          <BoardIo wifi={spec(props.product, "WiFi") === "Yes"} look={look} />

          {/* rear I/O shroud, and the VRM heatsinks (with fins) above and left of the socket */}
          <Solid
            size={[2.4, 9, 3.4]}
            position={[x + 1.3, top - 5.2, rear + 1.9]}
            kind="metal"
            look={look}
            edges
          />
          <Solid
            size={[1.8, 2.6, 8]}
            position={[x + 1, top - 2.4, socket[2] + 0.5]}
            kind="metal"
            look={look}
          />
          <Solid
            size={[1.8, 7, 2.2]}
            position={[x + 1, socket[1] - 0.5, rear + 4.4]}
            kind="metal"
            look={look}
          />
          {Array.from({ length: 6 }, (_, i) => (
            <Solid
              key={`fin${i}`}
              size={[0.5, 2.6, 0.15]}
              position={[x + 2.1, top - 2.4, socket[2] - 3 + i * 1.4]}
              kind="fin"
              look={look}
            />
          ))}
          {/* the capacitors next to the VRM */}
          {Array.from({ length: 5 }, (_, i) => (
            <Round
              key={`cap${i}`}
              radius={0.3}
              length={0.9}
              position={[x + 0.55, socket[1] - 4.6, socket[2] - 2.6 + i * 1.3]}
              axis="x"
              kind="metal"
              look={look}
            />
          ))}
          {/* 8-pin CPU power plug at the top edge */}
          <Solid
            size={[1, 0.9, 2]}
            position={[x + 0.6, top - 0.6, rear + 4]}
            kind="plastic"
            look={look}
          />

          {/* CPU socket: plastic frame and the metal retention bracket */}
          <Solid
            size={[0.3, 5.2, 5.2]}
            position={[x + 0.25, socket[1], socket[2]]}
            kind="slot"
            look={look}
          />
          <Solid
            size={[0.1, 5.4, 0.3]}
            position={[x + 0.45, socket[1], socket[2] - 2.6]}
            kind="metal"
            look={look}
          />
          <Solid
            size={[0.1, 5.4, 0.3]}
            position={[x + 0.45, socket[1], socket[2] + 2.6]}
            kind="metal"
            look={look}
          />

          {/* 4 memory slots with their latches */}
          {Array.from({ length: layout.dimms }, (_, i) => (
            <group key={`dimm${i}`}>
              <Solid
                size={[0.7, 13.3, 0.5]}
                position={[x + 0.45, socket[1], dimm(i)]}
                kind="slot"
                look={look}
              />
              <Solid
                size={[0.9, 0.6, 0.55]}
                position={[x + 0.55, socket[1] + 6.9, dimm(i)]}
                kind="plastic"
                look={look}
              />
            </group>
          ))}
          {/* 24-pin power plug at the front edge */}
          <Solid
            size={[1.4, 5.4, 1.2]}
            position={[x + 0.8, socket[1] - 2, front - 0.8]}
            kind="plastic"
            look={look}
          />

          {/* PCIe x16 slot with its metal armor, then the lower slots */}
          <Solid
            size={[0.8, 0.8, 9]}
            position={[x + 0.5, pcieY, rear + 6.5]}
            kind="metal"
            look={look}
          />
          {lowerSlots.map((y, i) => (
            <Solid
              key={`pcie${i}`}
              size={[0.7, 0.7, i === 0 ? 9 : 2.5]}
              position={[x + 0.45, y, rear + (i === 0 ? 6.5 : 3.25)]}
              kind="slot"
              look={look}
            />
          ))}
          {/* M.2 heatsink between the slots, chipset heatsink, CMOS battery */}
          {lowerSlots.length > 0 && (
            <Solid
              size={[0.5, 2.2, 8]}
              position={[x + 0.35, pcieY - 2, rear + 11]}
              kind="metal"
              look={look}
            />
          )}
          <Solid
            size={[0.9, 4.4, 4.4]}
            position={[
              x + 0.55,
              bottom + Math.min(6, height / 3),
              Math.min(front - 3.5, rear + 17),
            ]}
            kind="metal"
            look={look}
            edges
          />
          <Round
            radius={1}
            length={0.4}
            position={[x + 0.3, bottom + 2.5, rear + 12]}
            axis="x"
            kind="metal"
            look={look}
          />
          {/* SATA ports and front panel headers along the bottom edge */}
          {[0, 1, 2, 3].map((i) => (
            <Solid
              key={`sata${i}`}
              size={[0.8, 0.8, 1.2]}
              position={[x + 0.5, bottom + 4 + (i % 2) * 1, front - 0.9 - Math.floor(i / 2) * 1.4]}
              kind="slot"
              look={look}
            />
          ))}
          <Solid
            size={[0.6, 0.6, 5]}
            position={[x + 0.4, bottom + 0.6, front - 5]}
            kind="plastic"
            look={look}
          />
        </group>
      )}
    </Part>
  );
}

function CpuPart(props) {
  const { socket } = props.layout;
  return (
    <Part
      {...props}
      from={[10, 8, 0]}
      ghost={(color, lit) => (
        <Outline
          size={[0.5, 4, 4]}
          position={[socket[0] + 0.3, socket[1], socket[2]]}
          color={color}
          lit={lit}
        />
      )}
    >
      {(look) => (
        <group>
          {/* substrate, and the metal lid on top */}
          <Solid
            size={[0.2, 4, 4]}
            position={[socket[0] + 0.25, socket[1], socket[2]]}
            kind="pcb"
            look={look}
          />
          <Solid
            size={[0.35, 3.2, 3.2]}
            position={[socket[0] + 0.5, socket[1], socket[2]]}
            kind="metal"
            look={look}
            edges
          />
        </group>
      )}
    </Part>
  );
}

function CoolerPart(props) {
  const { product, layout, boot } = props;
  const { socket } = layout;
  const liquid = String(spec(product, "Type")).toLowerCase() === "liquid";
  const towerHeight = mm(product, "Height", 155);
  const radiator = mm(product, "Radiator Size", 240);
  const fans = Math.max(1, Math.round(radiator / 12));

  return (
    <Part
      {...props}
      from={[12, 10, 0]}
      ghost={(color, lit) => (
        <Outline
          size={[14, 12, 6]}
          position={[BOARD_X + 7.6, socket[1], socket[2]]}
          color={color}
          lit={lit}
        />
      )}
    >
      {(look) =>
        liquid ? (
          // pump on the CPU, two tubes, radiator and fans behind the front intake
          <group>
            <Round
              radius={2.6}
              length={2}
              position={[BOARD_X + 1.8, socket[1], socket[2]]}
              axis="x"
              kind="plastic"
              look={look}
            />
            <Round
              radius={1.9}
              length={0.2}
              position={[BOARD_X + 2.9, socket[1], socket[2]]}
              axis="x"
              kind="metal"
              look={look}
            />
            {[-1, 1].map((side) => (
              <Round
                key={side}
                radius={0.45}
                length={CASE.depth / 2 - 4 - socket[2]}
                position={[
                  BOARD_X + 2.6 + side * 0.9,
                  socket[1] + 1.5,
                  (socket[2] + CASE.depth / 2 - 4) / 2,
                ]}
                axis="z"
                kind="plastic"
                look={look}
              />
            ))}
            <Solid
              size={[12, radiator, 2.7]}
              position={[0, 10 + radiator / 2, CASE.depth / 2 - 4]}
              kind="chassis"
              look={look}
              edges
            />
            {Array.from({ length: fans }, (_, i) => (
              <Fan
                key={i}
                position={[0, 16 + i * 12, CASE.depth / 2 - 6.7]}
                size={12}
                look={look}
                boot={boot}
              />
            ))}
          </group>
        ) : (
          // air tower: base, heat pipes, a stack of aluminum fins, and its fan
          <group>
            <Solid
              size={[0.8, 4, 4]}
              position={[BOARD_X + 1, socket[1], socket[2]]}
              kind="metal"
              look={look}
            />
            {[-1.2, -0.4, 0.4, 1.2].map((y) => (
              <Round
                key={y}
                radius={0.3}
                length={towerHeight - 1}
                position={[BOARD_X + 1 + towerHeight / 2, socket[1] + y, socket[2]]}
                axis="x"
                kind="gold"
                look={look}
              />
            ))}
            {Array.from({ length: 18 }, (_, i) => (
              <Solid
                key={i}
                size={[0.12, 12, 6]}
                position={[BOARD_X + 3 + ((towerHeight - 3) / 18) * i, socket[1], socket[2]]}
                kind="fin"
                look={look}
              />
            ))}
            <Fan
              position={[BOARD_X + 1.5 + towerHeight / 2, socket[1], socket[2] + 4.3]}
              size={12}
              look={look}
              boot={boot}
            />
          </group>
        )
      }
    </Part>
  );
}

function RamPart(props) {
  const { product, layout } = props;
  const { socket } = layout;
  // "2x16GB" -> 2 sticks (2nd and 4th slots, like a real dual-channel setup), otherwise 4.
  // A Mini-ITX board has only 2 slots.
  const pair = /2\s?x/i.test(product?.name ?? "");
  const sticks = layout.dimms === 2 ? [0, 1] : pair ? [1, 3] : [0, 1, 2, 3];
  const rgb = String(spec(product, "RGB")).toLowerCase() === "yes";
  const z = layout.dimmZ;

  return (
    <Part
      {...props}
      from={[10, 12, 0]}
      ghost={(color, lit) =>
        (layout.dimms === 2 ? [0, 1] : [1, 3]).map((i) => (
          <Outline
            key={i}
            size={[3.4, 13.3, 0.6]}
            position={[BOARD_X + 2, socket[1], z(i)]}
            color={color}
            lit={lit}
          />
        ))
      }
    >
      {(look) => (
        <group>
          {sticks.map((i) => (
            <group key={i}>
              {/* board, gold contacts, heat spreader, and the light bar when it has RGB */}
              <Solid
                size={[3.1, 13.3, 0.12]}
                position={[BOARD_X + 2.1, socket[1], z(i)]}
                kind="pcb"
                look={look}
              />
              <Solid
                size={[0.3, 12.6, 0.1]}
                position={[BOARD_X + 0.7, socket[1], z(i)]}
                kind="gold"
                look={look}
              />
              <Solid
                size={[3.3, 13.3, 0.5]}
                position={[BOARD_X + 2.4, socket[1], z(i)]}
                kind="chassis"
                look={look}
                edges
              />
              {rgb && (
                <mesh position={[BOARD_X + 4.15, socket[1], z(i)]}>
                  <boxGeometry args={[0.25, 13, 0.45]} />
                  <meshBasicMaterial color={look.error ? look.errorColor : look.accent} />
                </mesh>
              )}
            </group>
          ))}
        </group>
      )}
    </Part>
  );
}

function StoragePart(props) {
  const { pcieY } = props.layout;
  const position = [BOARD_X + 0.4, pcieY + 3.5, BOARD_REAR + 11];
  return (
    <Part
      {...props}
      from={[8, 6, 0]}
      ghost={(color, lit) => (
        <Outline size={[0.3, 2.2, 8]} position={position} color={color} lit={lit} />
      )}
    >
      {(look) => (
        <group>
          {/* M.2 board with its memory chips and controller */}
          <Solid size={[0.12, 2.2, 8]} position={position} kind="pcb" look={look} edges />
          {[-2.4, 0, 2.4].map((dz) => (
            <Solid
              key={dz}
              size={[0.18, 1.6, 1.8]}
              position={add(position, [0.14, 0, dz])}
              kind="plastic"
              look={look}
            />
          ))}
        </group>
      )}
    </Part>
  );
}

function GpuPart(props) {
  const { product, layout, boot } = props;
  const g = gpuShape(product, layout);
  const ghost = gpuShape(null, layout);
  const shroud = CASE_COLORS[spec(product, "Color")] ?? CASE_COLORS.Black;
  const outer = g.x + g.tall / 2; // the side you see through the glass
  const finZone = g.thick * 0.4; // aluminum fins between the board and the fans
  const shroudHeight = g.thick - finZone - 0.5;
  const plugs = g.power >= 250 ? 2 : 1;

  return (
    <Part
      {...props}
      from={[16, 6, 0]}
      ghost={(color, lit) => (
        <Outline
          size={[ghost.tall, ghost.thick, ghost.length]}
          position={[ghost.x, ghost.y, ghost.z]}
          color={color}
          lit={lit}
        />
      )}
    >
      {(look) => (
        <group>
          {/* top to bottom: metal backplate, the card's board, the fin stack, the shroud */}
          <Solid
            size={[g.tall, 0.25, g.length]}
            position={[g.x, g.top - 0.12, g.z]}
            kind="metal"
            look={look}
          />
          <Solid
            size={[g.tall - 0.4, 0.2, g.length - 0.6]}
            position={[g.x, g.top - 0.35, g.z]}
            kind="pcb"
            look={look}
          />
          {Array.from({ length: Math.floor(g.length / 0.7) }, (_, i) => (
            <Solid
              key={`fin${i}`}
              size={[g.tall - 0.8, finZone, 0.08]}
              position={[g.x, g.top - 0.45 - finZone / 2, BOARD_REAR - 0.6 + i * 0.7]}
              kind="fin"
              look={look}
            />
          ))}
          {/* copper heat pipes running along the fins, showing at the glass side */}
          {[-1, 0, 1].map((i) => (
            <Round
              key={`pipe${i}`}
              radius={0.3}
              length={g.length - 2}
              position={[outer - 0.9 - (i + 1) * 0.8, g.top - 0.45 - finZone / 2, g.z]}
              axis="z"
              kind="copper"
              look={look}
            />
          ))}
          <Solid
            size={[g.tall, shroudHeight, g.length]}
            position={[g.x, g.top - g.thick + shroudHeight / 2, g.z]}
            kind="chassis"
            color={shroud}
            look={look}
            edges
          />
          {/* a metal accent line on the shroud, and the light strip, on the glass side */}
          <Solid
            size={[0.1, 0.3, g.length * 0.9]}
            position={[outer + 0.05, g.top - g.thick + shroudHeight * 0.75, g.z]}
            kind="metal"
            look={look}
          />
          <mesh position={[outer + 0.06, g.top - g.thick + shroudHeight * 0.35, g.z]}>
            <boxGeometry args={[0.1, 0.35, g.length * 0.6]} />
            <meshBasicMaterial color={look.error ? look.errorColor : look.accent} />
          </mesh>

          {/* rear bracket with the display ports, and the gold contacts in the slot */}
          <Solid
            size={[g.tall + 0.4, g.thick + 0.4, 0.12]}
            position={[g.x, g.y, OUTSIDE + 0.05]}
            kind="metal"
            look={look}
          />
          <Solid
            size={[g.tall - 1, g.thick - 1, BOARD_REAR - 1 - (OUTSIDE + 0.05)]}
            position={[g.x, g.y, (OUTSIDE + BOARD_REAR - 1) / 2]}
            kind="plastic"
            look={look}
          />
          {/* one HDMI and three DisplayPorts on the first slot row, vents on the rest */}
          {["hdmi", "dp", "dp", "dp"].map((type, i) => (
            <IoPort
              key={`out${i}`}
              type={type}
              position={[BOARD_X + 2.4 + i * 2.1, g.top - 0.9, OUTSIDE]}
              look={look}
            />
          ))}
          {Array.from({ length: Math.max(0, Math.floor((g.thick - 2) / 0.8)) }, (_, i) => (
            <Solid
              key={`vent${i}`}
              size={[g.tall - 2.5, 0.35, 0.05]}
              position={[g.x, g.top - 2.2 - i * 0.8, OUTSIDE - 0.04]}
              kind="plastic"
              look={look}
            />
          ))}
          <Solid
            size={[0.4, 0.5, 8]}
            position={[BOARD_X + 0.6, layout.pcieY, BOARD_REAR + 6.5]}
            kind="gold"
            look={look}
          />
          {/* power plugs on the top edge (two on power-hungry cards) */}
          {Array.from({ length: plugs }, (_, i) => (
            <Solid
              key={`plug${i}`}
              size={[1, 1, 2]}
              position={[outer - 0.8, g.top + 0.5, g.front - 5 - i * 2.4]}
              kind="plastic"
              look={look}
            />
          ))}

          {/* fans on the underside, blowing down */}
          {Array.from({ length: g.fans }, (_, i) => (
            <Fan
              key={i}
              position={[
                g.x,
                g.top - g.thick - 0.1,
                BOARD_REAR - 1 + (g.length / g.fans) * (i + 0.5),
              ]}
              size={g.fanSize}
              axis="y"
              color={shroud === CASE_COLORS.White ? shroud : undefined}
              look={look}
              boot={boot}
            />
          ))}
        </group>
      )}
    </Part>
  );
}
