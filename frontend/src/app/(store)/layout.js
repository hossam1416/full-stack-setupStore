"use client";

import { Box } from "@mui/material";
import { RequireAuth } from "@/components/AuthGuards";
import { ShopProvider } from "@/context/ShopContext";
import { CompareProvider } from "@/context/CompareContext";
import Footer from "@/components/Footer";
import Header from "./_components/Header";
import CompareTray from "./_components/CompareTray";

// Every page inside (store) needs a logged-in user and shares the store header + footer.
// ShopProvider keeps the cart count and favorites in sync across all of them;
// CompareProvider keeps the products picked for comparison (shown in the tray).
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
