"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Box, Button, ButtonBase, Drawer, IconButton } from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import MonoLabel from "@/components/MonoLabel";
import { HAIRLINE, tint } from "@/theme/patterns";

export const SIDEBAR_WIDTH = 240;

const LINKS = [
  { label: "Dashboard", href: "/admin" },
  { label: "Orders", href: "/admin/orders" },
  { label: "Products", href: "/admin/products" },
  { label: "Sections", href: "/admin/sections" },
  { label: "Categories", href: "/admin/categories" },
];

// Desktop: a fixed column on the left.
// Phone: a top bar with a ☰ button that opens the same links in a drawer.
export default function AdminSidebar() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* desktop */}
      <Box
        component="aside"
        sx={{
          display: { xs: "none", md: "block" },
          position: "fixed",
          inset: "0 auto 0 0",
          width: SIDEBAR_WIDTH,
          borderRight: HAIRLINE,
          bgcolor: "background.paper",
        }}
      >
        <SidebarContent />
      </Box>

      {/* phone */}
      <Box
        sx={{
          display: { xs: "flex", md: "none" },
          alignItems: "center",
          gap: 1,
          px: 2,
          py: 1,
          borderBottom: HAIRLINE,
          bgcolor: "background.paper",
        }}
      >
        <IconButton onClick={() => setOpen(true)} edge="start" aria-label="Open menu">
          <MenuIcon />
        </IconButton>
        <Logo href="/admin" height={28} />
      </Box>
      <Drawer open={open} onClose={() => setOpen(false)} sx={{ display: { md: "none" } }}>
        <Box sx={{ width: SIDEBAR_WIDTH, height: "100%" }}>
          <SidebarContent onNavigate={() => setOpen(false)} />
        </Box>
      </Drawer>
    </>
  );
}

// Logo, the admin pages, then the theme toggle and a link back to the store.
function SidebarContent({ onNavigate }) {
  const pathname = usePathname();

  return (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <Box sx={{ p: 2.5, borderBottom: HAIRLINE }}>
        <Logo href="/admin" height={30} />
        <MonoLabel color="primary.main" sx={{ display: "block", mt: 1 }}>
          / Admin panel
        </MonoLabel>
      </Box>

      <Box component="nav" sx={{ py: 1.5, flex: 1 }}>
        {LINKS.map((link) => {
          // "/admin" only matches itself; the others also match their sub pages
          const active =
            link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href);
          return (
            <ButtonBase
              key={link.href}
              component={Link}
              href={link.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              sx={{
                display: "flex",
                justifyContent: "flex-start",
                px: 2.5,
                py: 1.25,
                borderLeft: 2,
                borderColor: active ? "primary.main" : "transparent",
                bgcolor: active ? tint() : "transparent",
                color: active ? "primary.main" : "text.primary",
                fontSize: 15,
                fontWeight: 600,
                "&:hover": { color: "primary.main" },
              }}
            >
              {link.label}
            </ButtonBase>
          );
        })}
      </Box>

      <Box
        sx={{
          p: 2,
          borderTop: HAIRLINE,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Button component={Link} href="/dashboard" startIcon={<ArrowBackIcon />} size="small">
          Back to store
        </Button>
        <ThemeToggle />
      </Box>
    </Box>
  );
}
