import { Bungee_Inline, Chivo, Chivo_Mono } from "next/font/google";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import InitColorSchemeScript from "@mui/material/InitColorSchemeScript";
import Providers from "@/components/Providers";
import "./globals.css";

// Exposed as CSS variables and used by the theme (src/theme/theme.js -> FONTS)
const display = Bungee_Inline({ subsets: ["latin"], weight: "400", variable: "--font-display" });
const body = Chivo({ subsets: ["latin"], variable: "--font-body" });
const mono = Chivo_Mono({ subsets: ["latin"], variable: "--font-mono" });
const fontVariables = [display.variable, body.variable, mono.variable].join(" ");

export const metadata = {
  title: "Setup Store",
  description: "Your ultimate PC building and hardware store",
};

export default function RootLayout({ children }) {
  return (
    // suppressHydrationWarning: the script below adds the light/dark class to <html>
    // before React loads, so the server HTML and the browser HTML differ on purpose.
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body>
        {/* Applies the saved light/dark choice before the page paints (no flash) */}
        <InitColorSchemeScript attribute="class" />
        {/* Makes MUI styles render on the server in the right order */}
        <AppRouterCacheProvider>
          <Providers>{children}</Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
