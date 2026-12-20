import React from "react";
import Image from "next/image";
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
      subtitle="Twelve higher-education destinations with grading systems and immigration guides"
      activePath="/destinations"
    >
      <div className="space-y-8">
        <div className="max-w-2xl space-y-2 border-b border-[#E2E2DF] pb-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#515151]">
            Global Education Atlas
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#191919]">
            Country guides & academic frameworks
          </h2>
          <p className="text-sm text-[#494949]">
            Understand grading conversions, post-study work rules, and estimated monthly living
            costs across all {countries.length} verified study destinations.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {countries.map((country) => {
            const countryPrograms = programs.filter((p) => p.country.slug === country.slug);
            const uniCount = new Set(countryPrograms.map((p) => p.university.id)).size;
            const schCount = scholarships.filter((s) => s.countrySlug === country.slug).length;

            return (
              <Card key={country.id} interactive className="overflow-hidden flex flex-col">
                <div className="relative aspect-[16/9] w-full bg-[#F0F0EE]">
                  <Image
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
                      <h3 className="font-serif text-2xl text-[#191919]">{country.name}</h3>
                      <span className="font-mono text-xs text-[#515151]">{country.currency}</span>
                    </div>
                    <p className="text-sm text-[#505050] leading-relaxed">{country.overview}</p>
                  </div>

                  <div className="grid grid-cols-3 gap-3 rounded-md border border-[#E2E2DF] bg-[#F7F7F5] p-3 text-xs">
                    <div>
                      <p className="text-[#626262]">Institutions</p>
                      <p className="font-mono font-semibold text-[#191919] mt-0.5">{uniCount}</p>
                    </div>
                    <div>
                      <p className="text-[#626262]">Programs</p>
                      <p className="font-mono font-semibold text-[#191919] mt-0.5">
                        {countryPrograms.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#626262]">Scholarships</p>
                      <p className="font-mono font-semibold text-[#191919] mt-0.5">{schCount}</p>
                    </div>
                  </div>

                  <div className="text-xs text-[#505050] space-y-1">
                    <p>
                      <strong className="text-[#191919]">Post-study work:</strong>{" "}
                      {country.postStudyWorkSummary}
                    </p>
                    <p className="text-[#626262]">
                      Est. monthly living: {country.currency}{" "}
                      {country.estimatedLivingMinMonthly.toLocaleString("en-US")}–
                      {country.estimatedLivingMaxMonthly.toLocaleString("en-US")}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E2DF]">
                    <Link
                      href={`/destinations/${country.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#242424] hover:underline"
                    >
                      Explore {country.name} guide
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>

                    <a
                      href={country.officialStudyPortalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-[#505050] hover:text-[#191919]"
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
