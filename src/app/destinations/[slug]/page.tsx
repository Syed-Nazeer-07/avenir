import React from "react";
import { CampusImage } from "@/components/ui/CampusImage";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { WorkspaceOrPublicShell } from "@/components/layout/WorkspaceOrPublicShell";
import { Badge, VerificationBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { formatMoney } from "@/lib/currency/converter";
import {
  getAllEnrichedPrograms,
  getAllScholarships,
  getAllUniversities,
  getCountryBySlug,
} from "@/lib/db/repositories/catalogue";

export default async function DestinationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const country = await getCountryBySlug(slug);
  if (!country) notFound();

  const [allUniversities, allPrograms, allScholarships] = await Promise.all([
    getAllUniversities(),
    getAllEnrichedPrograms(),
    getAllScholarships(),
  ]);

  const universities = allUniversities.filter((u) => u.countrySlug === slug);
  const programs = allPrograms.filter((p) => p.country.slug === slug);
  const scholarships = allScholarships.filter((s) => s.countrySlug === slug);

  return (
    <WorkspaceOrPublicShell
      title={country.name}
      subtitle={`${country.region} · Official study & admissions guide`}
      activePath="/destinations"
    >
      <div className="space-y-8">
        <div>
          <Link
            href="/destinations"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#47414C] hover:text-[#8A263F]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All study destinations
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 relative min-h-[260px] rounded-xl overflow-hidden border border-[#DDD8DF]">
            <CampusImage
              src={country.heroImage}
              alt={`${country.name} academic destination`}
              fill
              priority
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 60vw"
            />
          </div>

          <Card className="lg:col-span-5 p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <VerificationBadge status={country.verificationStatus} />
                <span className="font-mono text-xs text-[#56505A]">
                  Verified {country.lastVerifiedDate}
                </span>
              </div>
              <h2 className="font-serif text-4xl text-[#1B1720]">{country.name}</h2>
              <p className="text-sm leading-relaxed text-[#47414C]">{country.overview}</p>
            </div>

            <div className="space-y-2 border-t border-[#DDD8DF] pt-4 text-xs">
              <div className="flex justify-between">
                <span className="text-[#56505A]">Local currency</span>
                <span className="font-mono font-semibold text-[#1B1720]">{country.currency}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#56505A]">Est. monthly living range</span>
                <span className="font-mono text-[#1B1720]">
                  {country.currency} {country.estimatedLivingMinMonthly.toLocaleString("en-US")}–
                  {country.estimatedLivingMaxMonthly.toLocaleString("en-US")}
                </span>
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href={country.officialStudyPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#8A263F] hover:underline"
                >
                  Official study portal
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
                <a
                  href={country.visaGuideUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#8A263F] hover:underline"
                >
                  Official visa rules
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <Card className="p-5 space-y-2">
            <h3 className="text-sm font-bold text-[#1B1720]">Grading & Evaluation</h3>
            <p className="text-xs leading-relaxed text-[#47414C]">{country.gradingSystemSummary}</p>
          </Card>
          <Card className="p-5 space-y-2">
            <h3 className="text-sm font-bold text-[#1B1720]">Post-Study Work Pathway</h3>
            <p className="text-xs leading-relaxed text-[#47414C]">{country.postStudyWorkSummary}</p>
          </Card>
          <Card className="p-5 space-y-2">
            <h3 className="text-sm font-bold text-[#1B1720]">Living Cost Assumptions</h3>
            <p className="text-xs leading-relaxed text-[#47414C]">{country.livingCostNotes}</p>
            <p className="text-[11px] font-mono text-[#56505A] pt-1">
              Source: {country.sourceOrganization}
            </p>
          </Card>
        </div>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-2xl text-[#1B1720]">
              Universities in {country.name}
            </h3>
            <Link href={`/discover?country=${country.slug}`}>
              <Button variant="secondary" size="sm">
                Filter {country.name} in Directory
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {universities.map((uni) => {
              const uniPrograms = programs.filter((p) => p.university.id === uni.id);
              return (
                <Card key={uni.id} className="overflow-hidden flex flex-col">
                  <div className="relative aspect-[16/9] w-full bg-[#F0EDF1]">
                    <CampusImage
                      src={uni.heroImage}
                      alt={uni.name}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 50vw"
                    />
                  </div>
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#684657]">{uni.city}</span>
                      <VerificationBadge status={uni.verificationStatus} />
                    </div>
                    <h4 className="text-lg font-semibold text-[#1B1720]">
                      <Link href={`/universities/${uni.slug}`} className="hover:text-[#8A263F]">
                        {uni.name}
                      </Link>
                    </h4>
                    <p className="text-xs text-[#47414C] leading-relaxed">{uni.overview}</p>
                    <div className="pt-2 border-t border-[#DDD8DF] space-y-1.5">
                      {uniPrograms.map(({ program }) => (
                        <div
                          key={program.id}
                          className="flex items-center justify-between text-xs gap-2"
                        >
                          <Link
                            href={`/programs/${program.slug}`}
                            className="text-[#8A263F] hover:underline truncate"
                          >
                            {program.name}
                          </Link>
                          <span className="font-mono text-[#1B1720] shrink-0">
                            {formatMoney(program.tuitionAnnualAmount, program.currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        {scholarships.length > 0 ? (
          <section className="space-y-4">
            <h3 className="font-serif text-2xl text-[#1B1720]">
              Scholarships tenable in {country.name}
            </h3>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {scholarships.map((sch) => (
                <Card key={sch.id} className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <Badge tone={sch.fundingCoverage === "fully_funded" ? "verified" : "gold"}>
                      {sch.fundingCoverage.replace("_", " ")}
                    </Badge>
                    <span className="font-mono text-[11px] text-[#56505A]">
                      {sch.deadline ?? "Check cycle"}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-[#1B1720]">{sch.name}</h4>
                  <p className="text-xs text-[#47414C] leading-relaxed">{sch.amountSummary}</p>
                  <a
                    href={sch.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#8A263F] hover:underline pt-1"
                  >
                    Official instructions
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                </Card>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </WorkspaceOrPublicShell>
  );
}
