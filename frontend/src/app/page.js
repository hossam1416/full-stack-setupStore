"use client";

import { GuestOnly } from "@/components/AuthGuards";
import Footer from "@/components/Footer";
import Hero from "./_components/Hero";
import Catalog from "./_components/Catalog";
import Builder from "./_components/Builder";
import Compare from "./_components/Compare";
import BestSellers from "./_components/BestSellers";
import FinalCta from "./_components/FinalCta";

// Public landing page. Logged-in users are sent to /dashboard by GuestOnly.
export default function LandingPage() {
  return (
    <GuestOnly>
      <main>
        <Hero />
        <Catalog />
        <Builder />
        <Compare />
        <BestSellers />
        <FinalCta />
      </main>
      <Footer variant="public" />
    </GuestOnly>
  );
}
