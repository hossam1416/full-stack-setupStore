"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Box, CircularProgress } from "@mui/material";
import { useAuth } from "@/context/AuthContext";

// Who may see a page, and where everyone else is sent.
//   <RequireAuth>  pages that need a logged-in user (the store, admin)
//   <GuestOnly>    pages only for visitors (landing, login, register...)
// The two work together through ?next=: RequireAuth sends a visitor to
// /login?next=/cart, and after login GuestOnly sends them back to /cart.

// Login link that brings the user back to `next` afterwards.
// loginHref("/products?section=pc-parts") -> "/login?next=%2Fproducts%3Fsection%3Dpc-parts"
export const loginHref = (next) => `/login?next=${encodeURIComponent(next)}`;

// Not logged in -> login page (then back here). adminOnly -> non-admins go to the dashboard.
export function RequireAuth({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const allowed = user && (!adminOnly || user.role === "admin");

  useEffect(() => {
    if (loading || allowed) return;
    router.replace(user ? "/dashboard" : loginHref(pathname));
  }, [loading, allowed, user, router, pathname]);

  if (!allowed) return <FullPageLoader />;
  return children;
}

// Logged in (already, or right after submitting the login/register form) -> move on.
// That's why the login and register pages never redirect themselves.
export function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.replace(redirectTarget());
  }, [loading, user, router]);

  if (loading || user) return <FullPageLoader />;
  return children;
}

// The page from ?next=, else the dashboard.
// Only same-site paths are accepted ("/cart" yes, "//evil.com" or "https://..." no).
function redirectTarget() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

// Shown while we don't know yet who the user is, or while redirecting.
function FullPageLoader() {
  return (
    <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
      <CircularProgress />
    </Box>
  );
}
