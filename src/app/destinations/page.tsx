import React from "react";
import { CampusImage } from "@/components/ui/CampusImage";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { WorkspaceOrPublicShell } from "@/components/layout/WorkspaceOrPublicShell";
import { Badge, VerificationBadge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import {
  getAllCountries,
  getAllEnrichedPrograms,
  getAllScholarships,
} from "@/lib/db/repositories/catalogue";

export default async function DestinationsPage() {
  const [countries, programs, scholarships] = await Promise.all([
    getAllCountries(),
    getAllEnrichedPrograms(),
    getAllScholarships(),
  ]);

  return (
    <WorkspaceOrPublicShell
      title="Study Destinations"
      subtitle={`${countries.length} higher-education destinations with grading systems and immigration guides`}
      activePath="/destinations"
    >
      <div className="space-y-8">
        <div className="max-w-2xl space-y-2 border-b border-[#DDD8DF] pb-5">
          <p className="text-xs font-semibold tracking-normal text-[#684657]">
            Global Education Atlas
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#1B1720]">
            Country guides & academic frameworks
          </h2>
          <p className="text-sm text-[#3E3843]">
            Understand grading conversions, post-study work rules, and estimated monthly living
            costs across all {countries.length} source-linked study destinations.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {countries.map((country) => {
            const countryPrograms = programs.filter((p) => p.country.slug === country.slug);
            const uniCount = new Set(countryPrograms.map((p) => p.university.id)).size;
            const schCount = scholarships.filter((s) => s.countrySlug === country.slug).length;

            return (
              <Card key={country.id} interactive className="overflow-hidden flex flex-col">
                <div className="relative aspect-[16/9] w-full bg-[#F0EDF1]">
                  <CampusImage
                    src={country.heroImage}
                    alt={`${country.name} landscape`}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <VerificationBadge status={country.verificationStatus} />
                    <Badge tone="neutral">{country.region}</Badge>
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif text-2xl text-[#1B1720]">{country.name}</h3>
                      <span className="font-mono text-xs text-[#684657]">{country.currency}</span>
                    </div>
                    <p className="text-sm text-[#47414C] leading-relaxed">{country.overview}</p>
                  </div>

                  <div className="grid grid-cols-3 gap-3 rounded-md border border-[#DDD8DF] bg-[#F6F5F7] p-3 text-xs">
                    <div>
                      <p className="text-[#56505A]">Institutions</p>
                      <p className="font-mono font-semibold text-[#1B1720] mt-0.5">{uniCount}</p>
                    </div>
                    <div>
                      <p className="text-[#56505A]">Programs</p>
                      <p className="font-mono font-semibold text-[#1B1720] mt-0.5">
                        {countryPrograms.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#56505A]">Scholarships</p>
                      <p className="font-mono font-semibold text-[#1B1720] mt-0.5">{schCount}</p>
                    </div>
                  </div>

                  <div className="text-xs text-[#47414C] space-y-1">
                    <p>
                      <strong className="text-[#1B1720]">Post-study work:</strong>{" "}
                      {country.postStudyWorkSummary}
                    </p>
                    <p className="text-[#56505A]">
                      Est. monthly living: {country.currency}{" "}
                      {country.estimatedLivingMinMonthly.toLocaleString("en-US")}–
                      {country.estimatedLivingMaxMonthly.toLocaleString("en-US")}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#DDD8DF]">
                    <Link
                      href={`/destinations/${country.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8A263F] hover:underline"
                    >
                      Explore {country.name} guide
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>

                    <a
                      href={country.officialStudyPortalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-[#47414C] hover:text-[#1B1720]"
                    >
                      Official portal
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </WorkspaceOrPublicShell>
  );
}
