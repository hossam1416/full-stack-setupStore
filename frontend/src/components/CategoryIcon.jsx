import MemoryOutlinedIcon from "@mui/icons-material/MemoryOutlined";
import VideogameAssetOutlinedIcon from "@mui/icons-material/VideogameAssetOutlined";
import DeveloperBoardOutlinedIcon from "@mui/icons-material/DeveloperBoardOutlined";
import ViewDayOutlinedIcon from "@mui/icons-material/ViewDayOutlined";
import StorageOutlinedIcon from "@mui/icons-material/StorageOutlined";
import PowerOutlinedIcon from "@mui/icons-material/PowerOutlined";
import DnsOutlinedIcon from "@mui/icons-material/DnsOutlined";
import AcUnitOutlinedIcon from "@mui/icons-material/AcUnitOutlined";
import ChairOutlinedIcon from "@mui/icons-material/ChairOutlined";
import MouseOutlinedIcon from "@mui/icons-material/MouseOutlined";
import KeyboardOutlinedIcon from "@mui/icons-material/KeyboardOutlined";
import HeadsetOutlinedIcon from "@mui/icons-material/HeadsetOutlined";
import MonitorOutlinedIcon from "@mui/icons-material/MonitorOutlined";
import DeskOutlinedIcon from "@mui/icons-material/DeskOutlined";
import ComputerOutlinedIcon from "@mui/icons-material/ComputerOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import { Box } from "@mui/material";
import { gridPattern } from "@/theme/patterns";

const SLOT_ICONS = {
  cpu: MemoryOutlinedIcon,
  gpu: VideogameAssetOutlinedIcon,
  motherboard: DeveloperBoardOutlinedIcon,
  ram: ViewDayOutlinedIcon,
  storage: StorageOutlinedIcon,
  psu: PowerOutlinedIcon,
  case: DnsOutlinedIcon,
  cooler: AcUnitOutlinedIcon,
};

// An icon for the kind of product: builder categories by their slot, others by a word
// in their name (this only picks the icon, nothing else depends on it).
export default function CategoryIcon({ category, sx }) {
  const SlotIcon = SLOT_ICONS[category?.builderSlot];
  if (SlotIcon) return <SlotIcon sx={sx} />;

  const name = category?.name?.toLowerCase() ?? "";
  if (name.includes("chair")) return <ChairOutlinedIcon sx={sx} />;
  if (name.includes("mouse") || name.includes("mice")) return <MouseOutlinedIcon sx={sx} />;
  if (name.includes("keyboard")) return <KeyboardOutlinedIcon sx={sx} />;
  if (name.includes("headset")) return <HeadsetOutlinedIcon sx={sx} />;
  if (name.includes("monitor")) return <MonitorOutlinedIcon sx={sx} />;
  if (name.includes("desk")) return <DeskOutlinedIcon sx={sx} />;
  if (/\bpcs?\b|workstation|laptop/.test(name)) return <ComputerOutlinedIcon sx={sx} />;
  return <Inventory2OutlinedIcon sx={sx} />;
}

// Shown where a product photo would be when the admin hasn't added one yet.
export function ImagePlaceholder({ category, iconSize = 44 }) {
  return (
    <Box sx={{ height: "100%", display: "grid", placeItems: "center", ...gridPattern(20) }}>
      <CategoryIcon category={category} sx={{ fontSize: iconSize, color: "text.disabled" }} />
    </Box>
  );
}
