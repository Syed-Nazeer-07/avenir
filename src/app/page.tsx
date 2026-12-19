import React from "react";
import { LandingShowcase } from "@/components/landing/LandingShowcase";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getAllCountries,
  getAllEnrichedPrograms,
  getAllScholarships,
  getAllUniversities,
  getExchangeRates,
} from "@/lib/db/repositories/catalogue";

export default async function HomePage() {
  const [user, countries, universities, programs, scholarships, rates] = await Promise.all([
    getCurrentUser(),
    getAllCountries(),
    getAllUniversities(),
    getAllEnrichedPrograms(),
    getAllScholarships(),
    getExchangeRates(),
  ]);
  const referenceDateIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2]">
      <SiteHeader user={user} activePath="/" />
      <main className="flex-1">
        <LandingShowcase
          isAuthenticated={Boolean(user)}
          countries={countries}
          programs={programs}
          scholarships={scholarships}
          rates={rates}
          universityCount={universities.length}
          referenceDateIso={referenceDateIso}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
