"use client";

import { Box } from "@mui/material";
import { RequireAuth } from "@/components/AuthGuards";
import { ShopProvider } from "@/context/ShopContext";
import { CompareProvider } from "@/context/CompareContext";
import Footer from "@/components/Footer";
import Header from "./_components/Header";
import CompareTray from "./_components/CompareTray";

export default function StoreLayout({ children }) {
  return (
    <RequireAuth>
      <ShopProvider>
        <CompareProvider>
          <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
            <Header />
            <Box component="main" sx={{ flex: 1 }}>
              {children}
            </Box>
            <Footer />
            <CompareTray />
          </Box>
        </CompareProvider>
      </ShopProvider>
    </RequireAuth>
  );
}
