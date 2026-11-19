"use client";

import { IconButton, Tooltip } from "@mui/material";
import { useColorScheme } from "@mui/material/styles";
import { AnimatePresence, motion } from "framer-motion";
import LightModeIcon from "@mui/icons-material/LightModeOutlined";
import DarkModeIcon from "@mui/icons-material/DarkModeOutlined";

// Switches between the light and dark color schemes.
// MUI remembers the choice in localStorage by itself.
export default function ThemeToggle() {
  const { mode, systemMode, setMode } = useColorScheme();

  // On the server (and the very first client render) the mode is not known yet:
  // render an empty button of the same size so nothing jumps when it appears.
  if (!mode) {
    return <IconButton disabled sx={{ width: 40, height: 40 }} />;
  }

  // "system" means "follow the OS", so resolve it to what is actually shown.
  const current = mode === "system" ? systemMode : mode;
  const next = current === "dark" ? "light" : "dark";

  return (
    <Tooltip title={next === "dark" ? "Dark mode" : "Light mode"}>
      <IconButton onClick={() => setMode(next)} aria-label="Toggle dark mode">
        {/* The icon rotates out and the new one rotates in */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={current}
            initial={{ rotate: -90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: 90, opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ display: "flex" }}
          >
            {current === "dark" ? <LightModeIcon /> : <DarkModeIcon />}
          </motion.span>
        </AnimatePresence>
      </IconButton>
    </Tooltip>
  );
}
