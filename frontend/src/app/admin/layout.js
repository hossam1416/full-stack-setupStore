"use client";

import { Box } from "@mui/material";
import { RequireAuth } from "@/components/AuthGuards";
import AdminSidebar, { SIDEBAR_WIDTH } from "./_components/AdminSidebar";

export default function AdminLayout({ children }) {
  return (
    <RequireAuth adminOnly>
      <AdminSidebar />
      <Box
        component="main"
        sx={{ ml: { md: `${SIDEBAR_WIDTH}px` }, p: { xs: 2, md: 4 }, maxWidth: 1400 }}
      >
        {children}
      </Box>
    </RequireAuth>
  );
}
