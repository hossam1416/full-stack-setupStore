import { Bungee_Inline, Chivo, Chivo_Mono } from "next/font/google";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import InitColorSchemeScript from "@mui/material/InitColorSchemeScript";
import Providers from "@/components/Providers";
import "./globals.css";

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
    // the theme script changes <html> before React loads
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body>
        {/* stops the flash of the wrong theme */}
        <InitColorSchemeScript attribute="class" />
        <AppRouterCacheProvider>
          <Providers>{children}</Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
