"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Box, ButtonBase, Container, Typography } from "@mui/material";
import { useAuth } from "@/context/AuthContext";
import MonoLabel from "@/components/MonoLabel";
import { HAIRLINE, tint } from "@/theme/patterns";

const PAGES = [
  { label: "Profile", href: "/account" },
  { label: "Orders", href: "/account/orders" },
  { label: "Saved builds", href: "/account/builds" },
];

// Shared by every /account page: the user's name on top, the page list on the left
// (a row of tabs on phones), the page itself on the right.
export default function AccountFrame({ children }) {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <AccountHeader />
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { md: "200px 1fr" },
          gap: { xs: 3, md: 6 },
          alignItems: "start",
        }}
      >
        <AccountNav />
        <Box sx={{ minWidth: 0 }}>{children}</Box>
      </Box>
    </Container>
  );
}

// / ACCOUNT
// hossam
// hossam@mail.com · member since Mar 2026
// (logging out is in the header's account menu)
function AccountHeader() {
  const { user } = useAuth();

  // createdAt only comes with GET /users/me (a page reload), not with the login answer
  const since =
    user?.createdAt &&
    new Date(user.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" });

  return (
    <Box sx={{ mb: { xs: 3, md: 5 }, minWidth: 0 }}>
      <MonoLabel color="primary.main">/ Account</MonoLabel>
      <Typography
        variant="h2"
        sx={{ fontSize: { xs: 30, md: 40 }, mt: 0.5, overflowWrap: "anywhere" }}
      >
        {user?.username}
      </Typography>
      <MonoLabel sx={{ textTransform: "none", overflowWrap: "anywhere" }}>
        {user?.email}
        {since && ` · member since ${since}`}
      </MonoLabel>
    </Box>
  );
}

// Profile / Orders / Saved builds. The current page gets a blue rule
// (on the left on desktop, underneath on phones).
function AccountNav() {
  const pathname = usePathname();

  return (
    <Box
      component="nav"
      aria-label="Account pages"
      sx={{
        display: "flex",
        flexDirection: { xs: "row", md: "column" },
        overflowX: "auto",
        borderBottom: { xs: HAIRLINE, md: "none" },
        borderLeft: { xs: "none", md: HAIRLINE },
      }}
    >
      {PAGES.map((page) => {
        const active = pathname === page.href;
        return (
          <ButtonBase
            key={page.href}
            component={Link}
            href={page.href}
            aria-current={active ? "page" : undefined}
            sx={{
              justifyContent: "flex-start",
              gap: 1.5,
              flexShrink: 0,
              px: 2,
              py: 1.25,
              // sits on top of the nav's own hairline
              mb: { xs: "-1px", md: 0 },
              ml: { xs: 0, md: "-1px" },
              borderBottom: { xs: 2, md: 0 },
              borderLeft: { xs: 0, md: 2 },
              borderColor: active ? "primary.main" : "transparent",
              bgcolor: { md: active ? tint() : "transparent" },
              color: active ? "primary.main" : "text.primary",
              fontSize: 15,
              fontWeight: 600,
              transition: "color 0.2s, background-color 0.2s",
              "&:hover": { color: "primary.main" },
            }}
          >
            {page.label}
          </ButtonBase>
        );
      })}
    </Box>
  );
}
