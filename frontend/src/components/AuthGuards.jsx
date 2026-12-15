"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Box, CircularProgress } from "@mui/material";
import { useAuth } from "@/context/AuthContext";

// RequireAuth: for logged in users, GuestOnly: for visitors

// go back to the same page after login
export const loginHref = (next) => `/login?next=${encodeURIComponent(next)}`;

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

export function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.replace(redirectTarget());
  }, [loading, user, router]);

  if (loading || user) return <FullPageLoader />;
  return children;
}

// only links inside our site, "//evil.com" is refused
function redirectTarget() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

function FullPageLoader() {
  return (
    <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
      <CircularProgress />
    </Box>
  );
}
