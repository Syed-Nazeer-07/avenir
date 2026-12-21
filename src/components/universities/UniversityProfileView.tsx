"use client";

import React, { useMemo, useState } from "react";
import { CampusImage } from "@/components/ui/CampusImage";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Calculator,
  FileCheck2,
  GitCompare,
  ShieldCheck,
} from "lucide-react";
import { Badge, EligibilityBadge, VerificationBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { formatMoney } from "@/lib/currency/converter";
import { computeDeadlineState } from "@/lib/deadlines/calculator";
import { assessEligibility } from "@/lib/eligibility/engine";
import type {
  CountryRecord,
  ProgramRecord,
  ScholarshipRecord,
  ShortlistItem,
  UniversityRecord,
  UserProfile,
} from "@/types/domain";

export function UniversityProfileView({
  university,
  country,
  programs,
  scholarships,
  initialProgramSlug,
  photoAttribution,
  userProfile,
  initialShortlists,
}: {
  university: UniversityRecord;
  country: CountryRecord;
  programs: ProgramRecord[];
  scholarships: ScholarshipRecord[];
  initialProgramSlug?: string;
  photoAttribution?: { artist: string; license: string; commonsUrl: string };
  userProfile: UserProfile | null;
  initialShortlists: ShortlistItem[];
}) {
  const router = useRouter();
  const [selectedSlug, setSelectedSlug] = useState(
    programs.find((p) => p.slug === initialProgramSlug)?.slug ?? programs[0]?.slug ?? "",
  );
  const [shortlists, setShortlists] = useState<ShortlistItem[]>(initialShortlists);
  const [busyShortlist, setBusyShortlist] = useState(false);
  const [busyApply, setBusyApply] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const activeProgram = useMemo(
    () => programs.find((p) => p.slug === selectedSlug) ?? programs[0],
    [programs, selectedSlug],
  );

  const shortlistEntry = activeProgram
    ? shortlists.find((s) => s.programId === activeProgram.id)
    : undefined;

  const eligibility = useMemo(() => {
    if (!activeProgram) return null;
    return assessEligibility(userProfile, activeProgram);
  }, [userProfile, activeProgram]);

  const linkedScholarships = useMemo(() => {
    if (!activeProgram) return [];
    const byId = new Set(activeProgram.scholarshipIds);
    return scholarships.filter((s) => byId.has(s.id) || s.universitySlug === university.slug);
  }, [activeProgram, scholarships, university.slug]);

  async function handleToggleShortlist() {
    if (!activeProgram) return;
    if (!userProfile) {
      router.push(`/auth?next=${encodeURIComponent(`/universities/${university.slug}?program=${activeProgram.slug}`)}`);
      return;
    }
    setBusyShortlist(true);
    setActionFeedback(null);
    try {
      if (shortlistEntry) {
        const res = await fetch(`/api/shortlist/${shortlistEntry.id}`, { method: "DELETE" });
        if (res.ok) {
          setShortlists((prev) => prev.filter((s) => s.id !== shortlistEntry.id));
          setActionFeedback("Removed from shortlist.");
        }
      } else {
        const res = await fetch("/api/shortlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ programId: activeProgram.id, priority: "high" }),
        });
        const data = await res.json();
        if (res.ok && data.item) {
          setShortlists((prev) => [data.item, ...prev]);
          setActionFeedback("Saved to your shortlist.");
        }
      }
    } finally {
      setBusyShortlist(false);
    }
  }

  async function handleStartApplication() {
    if (!activeProgram) return;
    if (!userProfile) {
      router.push(`/auth?next=${encodeURIComponent(`/universities/${university.slug}?program=${activeProgram.slug}`)}`);
      return;
    }
    setBusyApply(true);
    setActionFeedback(null);
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programId: activeProgram.id,
          stage: "considering",
          targetIntake: activeProgram.intakeTerms[0] ?? "Autumn 2027",
        }),
      });
      if (res.ok) {
        router.push("/applications");
      } else {
        const data = await res.json();
        setActionFeedback(data.error ?? "Could not start application.");
      }
    } finally {
      setBusyApply(false);
    }
  }

  const deadline = activeProgram
    ? computeDeadlineState(activeProgram.applicationDeadline, activeProgram.applicationStatus)
    : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/discover"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#47414C] hover:text-[#8A263F]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to university directory
        </Link>

        <Link
          href={`/destinations/${country.slug}`}
          className="text-xs font-medium text-[#8A263F] hover:underline"
        >
          {country.name} Destination Guide →
        </Link>
      </div>

      {/* University-Wide Profile Header */}
      <section className="grid gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 flex flex-col overflow-hidden rounded-xl border border-[#DDD8DF] bg-[#FFFFFF]">
          <div className="relative aspect-[16/10] w-full bg-[#F0EDF1]">
            <CampusImage
              src={university.heroImage}
              alt={`${university.name} campus architecture`}
              fill
              priority
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 60vw"
            />
          </div>
          {photoAttribution ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DDD8DF] px-4 py-2 text-[11px] text-[#56505A]">
              <span>
                Photo: {photoAttribution.artist} ({photoAttribution.license})
              </span>
              <a
                href={photoAttribution.commonsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-[#1B1720]"
              >
                Wikimedia Commons
              </a>
            </div>
          ) : null}
        </div>

        <Card className="lg:col-span-5 p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <VerificationBadge status={university.verificationStatus} />
              <span className="font-mono text-[11px] text-[#56505A]">
                Verified {university.lastVerifiedDate} · {university.academicYear}
              </span>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#684657]">
                {university.city}, {country.name}
              </p>
              <h2 className="mt-1 font-serif text-3xl sm:text-4xl leading-tight text-[#1B1720]">
                {university.name}
              </h2>
            </div>

            <p className="text-sm leading-relaxed text-[#47414C]">{university.overview}</p>
          </div>

          <div className="space-y-2.5 border-t border-[#DDD8DF] pt-4 text-xs">
            <div className="flex justify-between gap-3">
              <span className="text-[#56505A]">Institution governance</span>
              <span className="font-medium text-[#1B1720] capitalize">
                {university.institutionType.replace("_", " ")} · Est. {university.foundedYear}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[#56505A]">Est. annual living cost</span>
              <span className="font-mono font-medium text-[#1B1720]">
                {formatMoney(university.estimatedLivingAnnual, university.livingCurrency)} (Estimate)
              </span>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={university.officialWebsiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#8A263F] hover:underline"
              >
                Official website
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>
              <a
                href={university.admissionsPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#8A263F] hover:underline"
              >
                Admissions portal
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>
              <a
                href={university.tuitionScheduleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#8A263F] hover:underline"
              >
                Tuition schedule
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </Card>
      </section>

      {/* University-Wide Living & Ranking Context (explicitly separated from program requirements) */}
      <section className="grid gap-4 md:grid-cols-3">
        <Card className="p-5 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#56505A]">
            University-Wide Living Estimate
          </p>
          <p className="font-mono text-lg font-semibold text-[#1B1720]">
            {formatMoney(university.estimatedLivingAnnual, university.livingCurrency)} / year
          </p>
          <p className="text-xs text-[#47414C] leading-relaxed">{university.livingCostNotes}</p>
        </Card>

        <Card className="p-5 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#56505A]">
            Published Ranking Reference
          </p>
          <p className="text-sm font-bold text-[#1B1720]">
            {university.rankingSummary ?? "Not listed"}
          </p>
          <p className="text-xs text-[#47414C] leading-relaxed">
            {university.rankingMethodologyNote ??
              "Evaluate departmental curriculum and faculty fit directly."}
          </p>
        </Card>

        <Card className="p-5 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#56505A]">
            Institutional Source Record
          </p>
          <p className="text-sm font-bold text-[#1B1720]">{university.sourceOrganization}</p>
          <p className="text-xs text-[#47414C] leading-relaxed">{university.campusNotes}</p>
          <a
            href={university.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#8A263F] hover:underline pt-1"
          >
            Verify university source
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </a>
        </Card>
      </section>

      {/* Program-Specific Requirements Section */}
      {activeProgram ? (
        <section className="space-y-5 border-t border-[#DDD8DF] pt-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-normal text-[#684657]">
                Program-Specific Admissions & Fees
              </p>
              <h3 className="mt-1 font-serif text-2xl sm:text-3xl text-[#1B1720]">
                Select an academic program
              </h3>
            </div>

            <div className="flex flex-wrap gap-2">
              {programs.map((prog) => (
                <button
                  key={prog.id}
                  type="button"
                  onClick={() => setSelectedSlug(prog.slug)}
                  className={`rounded-md border px-3 py-2 text-xs font-medium transition-colors text-left ${
                    prog.slug === activeProgram.slug
                      ? "border-[#8A263F] bg-[#8A263F] text-[#F6F5F7]"
                      : "border-[#DDD8DF] bg-[#FFFFFF] text-[#47414C] hover:border-[#C6C0C9]"
                  }`}
                >
                  <span
                    className={`uppercase font-mono text-[10px] mr-1.5 ${
                      prog.slug === activeProgram.slug ? "text-[#F1E4E9]" : "text-[#56505A]"
                    }`}
                  >
                    {prog.degreeLevel}
                  </span>
                  {prog.name}
                </button>
              ))}
            </div>
          </div>

          <Card className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5 border-b border-[#DDD8DF] pb-6">
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <VerificationBadge status={activeProgram.verificationStatus} />
                  <Badge tone="neutral" className="uppercase font-mono">
                    {activeProgram.degreeLevel}
                  </Badge>
                  <Badge tone="gold" className="capitalize">
                    {activeProgram.studyFormat}
                  </Badge>
                  <Badge tone="forest">{activeProgram.deliveryLanguage}</Badge>
                  <Badge tone="neutral">{activeProgram.durationMonths} months</Badge>
                </div>
                <h4 className="font-serif text-3xl text-[#1B1720]">{activeProgram.name}</h4>
                <p className="text-sm text-[#47414C]">
                  {activeProgram.department} · {activeProgram.subject} ·{" "}
                  {activeProgram.specialization}{" "}
                  <Link
                    href={`/programs/${activeProgram.slug}`}
                    className="ml-1 font-medium text-[#8A263F] hover:underline"
                  >
                    Open full program page →
                  </Link>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Button
                  type="button"
                  variant={shortlistEntry ? "primary" : "secondary"}
                  loading={busyShortlist}
                  onClick={handleToggleShortlist}
                >
                  {shortlistEntry ? (
                    <>
                      <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                      Shortlisted
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-4 w-4" aria-hidden="true" />
                      Save to shortlist
                    </>
                  )}
                </Button>

                <Link href={`/compare?programs=${activeProgram.id}`}>
                  <Button type="button" variant="secondary">
                    <GitCompare className="h-4 w-4" aria-hidden="true" />
                    Compare
                  </Button>
                </Link>

                <Button type="button" loading={busyApply} onClick={handleStartApplication}>
                  <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                  Start application
                </Button>
              </div>
            </div>

            {actionFeedback ? (
              <div className="rounded-md border border-[#C3DFD0] bg-[#E8F2ED] px-3.5 py-2 text-xs text-[#1D5C43]">
                {actionFeedback}
              </div>
            ) : null}

            {/* Program Metrics Grid */}
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-[#DDD8DF] bg-[#F6F5F7] p-4 space-y-1">
                <p className="text-xs font-semibold text-[#56505A]">Published Tuition</p>
                <p className="font-mono text-xl font-semibold text-[#1B1720]">
                  {formatMoney(activeProgram.tuitionAnnualAmount, activeProgram.currency)}
                </p>
                <p className="text-[11px] font-medium text-[#684657]">{activeProgram.feeCategory}</p>
                <p className="text-[11px] text-[#47414C] pt-1">{activeProgram.tuitionNotes}</p>
              </div>

              <div className="rounded-lg border border-[#DDD8DF] bg-[#F6F5F7] p-4 space-y-1">
                <p className="text-xs font-semibold text-[#56505A]">Deadlines & Intakes</p>
                <p className="font-mono text-xl font-semibold text-[#1B1720]">
                  {deadline?.formattedDate}
                </p>
                <p className="text-[11px] font-medium text-[#8A263F]">
                  {deadline?.label} · {activeProgram.intakeTerms.join(", ")}
                </p>
                <p className="text-[11px] text-[#47414C] pt-1">{activeProgram.deadlineNotes}</p>
              </div>

              <div className="rounded-lg border border-[#DDD8DF] bg-[#F6F5F7] p-4 space-y-1">
                <p className="text-xs font-semibold text-[#56505A]">Academic Threshold</p>
                <p className="font-mono text-xl font-semibold text-[#1B1720]">
                  {activeProgram.minGpa4Scale !== null
                    ? `~${activeProgram.minGpa4Scale.toFixed(2)} / 4.0`
                    : "Not published (Holistic)"}
                </p>
                <p className="text-[11px] text-[#47414C] pt-1">
                  {activeProgram.academicRequirementSummary}
                </p>
              </div>

              <div className="rounded-lg border border-[#DDD8DF] bg-[#F6F5F7] p-4 space-y-1">
                <p className="text-xs font-semibold text-[#56505A]">Language & Standardized Tests</p>
                <p className="font-mono text-sm font-bold text-[#1B1720]">
                  {activeProgram.ieltsMin ? `IELTS ${activeProgram.ieltsMin}` : "IELTS: Not published"}
                  {" · "}
                  {activeProgram.toeflMin ? `TOEFL ${activeProgram.toeflMin}` : "TOEFL: Not published"}
                </p>
                <p className="text-[11px] font-medium text-[#8A263F] capitalize">
                  GRE: {activeProgram.grePolicy.replace("_", " ")}
                </p>
                <p className="text-[11px] text-[#47414C] pt-1">{activeProgram.languagePolicyNotes}</p>
                <p className="text-[11px] text-[#47414C]">{activeProgram.greNotes}</p>
              </div>
            </div>

            {/* Inline Eligibility Breakdown */}
            {eligibility ? (
              <div className="rounded-lg border border-[#DDD8DF] bg-[#FFFFFF] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#8A263F]" aria-hidden="true" />
                    <h5 className="text-sm font-bold text-[#1B1720]">
                      Your Profile Eligibility Preview
                    </h5>
                  </div>
                  <EligibilityBadge status={eligibility.status} />
                </div>
                <p className="text-xs text-[#47414C] leading-relaxed">
                  {eligibility.qualitativeGuidance}
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 pt-1">
                  {eligibility.criteria.map((c) => (
                    <div
                      key={c.criterion}
                      className="rounded border border-[#DDD8DF] bg-[#F6F5F7] p-3 space-y-1"
                    >
                      <p className="text-[11px] font-semibold text-[#1B1720]">{c.criterion}</p>
                      <p className="text-[11px] text-[#47414C] leading-relaxed">{c.explanation}</p>
                    </div>
                  ))}
                </div>
                {eligibility.scaleNotice ? (
                  <p className="text-[11px] text-[#7E5514]">{eligibility.scaleNotice}</p>
                ) : null}
              </div>
            ) : null}

            {/* Linked Scholarships & Cost Estimator Shortcut */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#DDD8DF] pt-5 text-xs">
              <div className="space-y-1">
                <p className="font-semibold text-[#1B1720]">
                  Official Program Source: {activeProgram.sourceOrganization}
                </p>
                <p className="font-mono text-[#56505A]">
                  Academic year {activeProgram.academicYear} · Last verified {activeProgram.lastVerifiedDate} · App fee:{" "}
                  {activeProgram.applicationFeeAmount !== null && activeProgram.applicationFeeCurrency
                    ? formatMoney(activeProgram.applicationFeeAmount, activeProgram.applicationFeeCurrency)
                    : "Not published / Check portal"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link href={`/financial-planner?program=${activeProgram.id}`}>
                  <Button type="button" variant="outline" size="sm">
                    <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                    Estimate total cost
                  </Button>
                </Link>
                <a
                  href={activeProgram.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#8A263F] hover:underline"
                >
                  Open official program page
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            {linkedScholarships.length > 0 ? (
              <div className="border-t border-[#DDD8DF] pt-5 space-y-3">
                <h5 className="text-sm font-bold text-[#1B1720]">
                  Applicable & Associated Scholarships
                </h5>
                <div className="grid gap-3 md:grid-cols-2">
                  {linkedScholarships.map((sch) => (
                    <div
                      key={sch.id}
                      className="rounded-md border border-[#DDD8DF] bg-[#F6F5F7] p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#1B1720]">{sch.name}</span>
                        <Badge tone={sch.fundingCoverage === "fully_funded" ? "verified" : "gold"}>
                          {sch.fundingCoverage.replace("_", " ")}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#47414C]">{sch.amountSummary}</p>
                      <a
                        href={sch.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8A263F] hover:underline"
                      >
                        Official award terms
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </Card>
        </section>
      ) : null}
    </div>
  );
}
