"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Container,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import FavoriteBorderOutlinedIcon from "@mui/icons-material/FavoriteBorderOutlined";
import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import LogoutIcon from "@mui/icons-material/Logout";
import { useAuth } from "@/context/AuthContext";
import { useShop } from "@/context/ShopContext";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import { tint } from "@/theme/patterns";
import SearchBox, { MobileSearch } from "./SearchBox";
import ShopMenu from "./ShopMenu";
import MobileNav from "./MobileNav";

const BAR_HEIGHT = 64;

// The store's main links (also passed to the mobile drawer). `menu: true` = opens the shop menu.
const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Shop", href: "/products", menu: true },
  { label: "PC Builder", href: "/builder" },
  { label: "Compare", href: "/compare" },
];

// "/products/rtx-4070" still highlights "Shop"
const isActive = (pathname, href) => pathname === href || pathname.startsWith(`${href}/`);

export default function Header() {
  const pathname = usePathname();
  const { cartCount, favoriteIds } = useShop();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={{
        borderBottom: 1,
        borderColor: "divider",
        // see-through bar that blurs the page behind it
        bgcolor: "rgba(var(--mui-palette-background-paperChannel) / 0.85)",
        backdropFilter: "blur(8px)",
      }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ minHeight: { xs: BAR_HEIGHT }, gap: { xs: 1, md: 2 } }}>
          <IconButton
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            sx={{ display: { md: "none" }, ml: -1 }}
          >
            <MenuIcon />
          </IconButton>

          <Logo href="/dashboard" height={30} />

          {/* Desktop links */}
          <Box
            component="nav"
            sx={{ display: { xs: "none", md: "flex" }, ml: 2, alignSelf: "stretch" }}
          >
            {NAV_ITEMS.map((item) => {
              const link = (
                <NavLink key={item.href} {...item} active={isActive(pathname, item.href)} />
              );
              return item.menu ? <ShopMenu key={item.href}>{link}</ShopMenu> : link;
            })}
          </Box>

          <Box sx={{ ml: "auto", display: "flex", alignItems: "center", gap: 0.5 }}>
            <Box sx={{ display: { xs: "none", md: "block" }, mr: 1 }}>
              <SearchBox />
            </Box>
            <Box sx={{ display: { md: "none" } }}>
              <MobileSearch />
            </Box>
            <ThemeToggle />
            <CountIcon href="/favorites" label="Favorites" count={favoriteIds.length} hideOnPhone>
              <FavoriteBorderOutlinedIcon />
            </CountIcon>
            <CountIcon href="/cart" label="Cart" count={cartCount}>
              <ShoppingCartOutlinedIcon />
            </CountIcon>
            <UserMenu />
          </Box>
        </Toolbar>
      </Container>

      <MobileNav
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        links={NAV_ITEMS}
        isActive={isActive}
      />
    </AppBar>
  );
}

// A top-bar link. On hover a blue line fills in along the top edge (left to right)
// and the background gets a light blue tint. The current page keeps the full line.
// Inside the shop menu, the same look stays while the menu is open (data-open).
function NavLink({ label, href, active, menu }) {
  const highlighted = {
    color: "text.primary",
    bgcolor: tint(),
    "&::before": { transform: "scaleX(1)" },
  };

  return (
    <Box
      component={Link}
      href={href}
      aria-current={active ? "page" : undefined}
      sx={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        gap: 0.25,
        height: "100%",
        px: 2,
        fontSize: 14,
        fontWeight: 600,
        textDecoration: "none",
        color: active ? "text.primary" : "text.secondary",
        transition: "color 0.2s, background-color 0.2s",
        "&::before": {
          content: '""',
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 2,
          bgcolor: "primary.main",
          transform: active ? "scaleX(1)" : "scaleX(0)",
          transformOrigin: "left",
          transition: "transform 0.25s ease-out",
        },
        "&:hover": highlighted,
        "[data-open='true'] > &": highlighted,
        "[data-open='true'] > & .chevron": { transform: "rotate(180deg)" },
      }}
    >
      {label}
      {menu && (
        <ExpandMoreIcon className="chevron" sx={{ fontSize: 18, transition: "transform 0.2s" }} />
      )}
    </Box>
  );
}

// Icon button with a number badge. When the number changes it pops a little.
function CountIcon({ href, label, count, hideOnPhone = false, children }) {
  return (
    <Tooltip title={label}>
      <IconButton
        component={Link}
        href={href}
        aria-label={`${label} (${count})`}
        sx={{ display: hideOnPhone ? { xs: "none", sm: "inline-flex" } : undefined }}
      >
        <Badge
          color="primary"
          invisible={count === 0}
          badgeContent={
            <motion.span
              key={count}
              initial={{ scale: 1.6 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 15 }}
            >
              {count}
            </motion.span>
          }
        >
          {children}
        </Badge>
      </IconButton>
    </Tooltip>
  );
}

// Avatar button: My account, Admin panel (admins only) and Log out.
function UserMenu() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [anchor, setAnchor] = useState(null);
  const close = () => setAnchor(null);

  const links = [
    { label: "My account", href: "/account", Icon: PersonOutlinedIcon },
    ...(user?.role === "admin"
      ? [{ label: "Admin panel", href: "/admin", Icon: AdminPanelSettingsOutlinedIcon }]
      : []),
  ];

  function handleLogout() {
    close();
    logout();
    router.replace("/");
  }

  return (
    <>
      <IconButton
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-label="Account menu"
        sx={{ mr: -1 }}
      >
        <Avatar
          sx={{ width: 30, height: 30, bgcolor: "primary.main", fontSize: 14, borderRadius: 1 }}
        >
          {user?.username?.[0]?.toUpperCase()}
        </Avatar>
      </IconButton>

      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={close}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{
          paper: { sx: { mt: 1, minWidth: 200, border: 1, borderColor: "divider" }, elevation: 0 },
        }}
      >
        {links.map(({ label, href, Icon }) => (
          <MenuItem key={href} component={Link} href={href} onClick={close}>
            <ListItemIcon>
              <Icon fontSize="small" />
            </ListItemIcon>
            {label}
          </MenuItem>
        ))}
        <Divider />
        <MenuItem onClick={handleLogout} sx={{ color: "error.main" }}>
          <ListItemIcon sx={{ color: "inherit" }}>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          Log out
        </MenuItem>
      </Menu>
    </>
  );
}
