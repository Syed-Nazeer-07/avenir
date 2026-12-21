"use client";

import React, { useState } from "react";
import { CampusImage } from "@/components/ui/CampusImage";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Award,
  Bookmark,
  Calculator,
  CalendarClock,
  Check,
  GitCompare,
  GraduationCap,
  ShieldCheck,
} from "lucide-react";
import { Badge, VerificationBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { convertCurrency, formatMoney } from "@/lib/currency/converter";
import { computeDeadlineState } from "@/lib/deadlines/calculator";
import { assessEligibility } from "@/lib/eligibility/engine";
import type {
  CountryRecord,
  CurrencyCode,
  ExchangeRateSnapshot,
  ProgramRecord,
  ScholarshipRecord,
  UniversityRecord,
  UserProfile,
} from "@/types/domain";

export function ProgramDetailView({
  program,
  university,
  country,
  scholarships,
  rates,
  userProfile,
  initialShortlisted,
}: {
  program: ProgramRecord;
  university: UniversityRecord;
  country: CountryRecord;
  scholarships: ScholarshipRecord[];
  rates: Record<CurrencyCode, ExchangeRateSnapshot>;
  userProfile: UserProfile | null;
  initialShortlisted: boolean;
}) {
  const router = useRouter();
  const [displayCurrency, setDisplayCurrency] = useState<"ORIGINAL" | CurrencyCode>("ORIGINAL");
  const [isShortlisted, setIsShortlisted] = useState(initialShortlisted);
  const [saving, setSaving] = useState(false);

  const eligibility = assessEligibility(userProfile, program);
  const deadlineCalc = computeDeadlineState(
    program.applicationDeadline,
    program.applicationStatus,
  );
  const linkedScholarships = scholarships.filter((s) =>
    program.scholarshipIds.includes(s.id),
  );

  const convertedTuition =
    displayCurrency === "ORIGINAL" || program.tuitionAnnualAmount === null
      ? null
      : convertCurrency(program.tuitionAnnualAmount, program.currency, displayCurrency, rates);

  const missingDisclosures: string[] = [];
  if (program.tuitionAnnualAmount === null) {
    missingDisclosures.push("Published annual tuition varies by credit/band — verify on the official tuition schedule.");
  }
  if (program.minGpa4Scale === null) {
    missingDisclosures.push("Fixed numeric GPA cutoff is not published (holistic admissions evaluation).");
  }
  if (program.ieltsMin === null && program.toeflMin === null) {
    missingDisclosures.push("Exact IELTS/TOEFL minimum threshold is not verified or varies by exemption.");
  }
  if (program.grePolicy === "unverified") {
    missingDisclosures.push("GRE/GMAT policy is unverified for the current cohort.");
  }
  if (!program.applicationDeadline && program.applicationStatus !== "rolling") {
    missingDisclosures.push("Exact cohort application cutoff date is unavailable.");
  }

  async function handleShortlist() {
    if (!userProfile) {
      router.push(`/auth?next=/programs/${program.slug}`);
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/shortlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ programId: program.id, priority: "medium" }),
      });
      if (res.ok) setIsShortlisted(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs">
          <Link
            href="/discover"
            className="inline-flex items-center gap-1.5 font-medium text-[#47414C] hover:text-[#8A263F]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Discover directory
          </Link>
          <span className="text-[#C6C0C9]">/</span>
          <Link
            href={`/universities/${university.slug}`}
            className="font-medium text-[#8A263F] hover:underline"
          >
            {university.name}
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={isShortlisted ? "secondary" : "primary"}
            loading={saving}
            disabled={isShortlisted}
            onClick={handleShortlist}
          >
            {isShortlisted ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                In Shortlist
              </>
            ) : (
              <>
                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                Add to Shortlist
              </>
            )}
          </Button>
          <Link href={`/compare?programs=${program.id}`}>
            <Button variant="outline" size="sm">
              <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
              Compare
            </Button>
          </Link>
          <Link href={`/financial-planner?program=${program.id}`}>
            <Button variant="outline" size="sm">
              <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
              Estimate Total Cost
            </Button>
          </Link>
        </div>
      </div>

      {/* Header Dossier Banner */}
      <div className="grid gap-6 lg:grid-cols-12 items-stretch">
        <Card className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <VerificationBadge status={program.verificationStatus} />
              <span className="text-xs font-medium uppercase tracking-[0.08em] text-[#56505A]">
                {program.degreeLevel} · {program.studyFormat} · Cycle {program.admissionsCycle}
              </span>
            </div>

            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#684657]">
              {university.name} · {program.department}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl leading-[1.08] text-[#1B1720]">
              {program.name}
            </h2>
            <p className="text-sm text-[#47414C]">
              Specialization in <strong className="text-[#1B1720]">{program.specialization}</strong>{" "}
              · Delivered in {program.deliveryLanguage} · {university.city}, {country.name}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-4 border-t border-[#DDD8DF] pt-5 text-xs">
            <div>
              <p className="text-[#56505A]">Duration</p>
              <p className="font-mono text-base font-semibold text-[#1B1720] mt-0.5">
                {program.durationMonths} months
              </p>
            </div>
            <div>
              <p className="text-[#56505A]">Annual Tuition ({program.academicYear})</p>
              <p className="font-mono text-base font-semibold text-[#1B1720] mt-0.5">
                {formatMoney(program.tuitionAnnualAmount, program.currency)}
              </p>
            </div>
            <div>
              <p className="text-[#56505A]">Intake Terms</p>
              <p className="font-semibold text-[#1B1720] mt-0.5">
                {program.intakeTerms.join(", ")}
              </p>
            </div>
            <div>
              <p className="text-[#56505A]">Application Cutoff</p>
              <p className="font-mono text-base font-semibold text-[#1B1720] mt-0.5">
                {deadlineCalc.urgency === "passed"
                  ? `${deadlineCalc.formattedDate} (cycle closed)`
                  : deadlineCalc.formattedDate}
              </p>
            </div>
          </div>
        </Card>

        <div className="lg:col-span-4 relative min-h-[240px] rounded-xl overflow-hidden border border-[#DDD8DF] bg-[#F0EDF1]">
          <CampusImage
            src={university.heroImage}
            alt={`${university.name} campus`}
            fill
            priority
            className="object-cover"
            sizes="(max-width: 1024px) 100vw, 33vw"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1B1720]/85 to-transparent p-4 text-[#F6F5F7] text-xs space-y-1">
            <p className="font-semibold">{university.shortName} · {country.name}</p>
            <p className="text-[#F6F5F7]/80">Last verified {program.lastVerifiedDate}</p>
          </div>
        </div>
      </div>

      {/* Explicit Missing Data Notice when incomplete */}
      {missingDisclosures.length > 0 ? (
        <Card className="p-4 border-[#E5CFA2] bg-[#FCF7ED] space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#684657]">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Explicit Missing / Holistic Data Disclosures</span>
          </div>
          <ul className="list-disc pl-5 text-xs text-[#47414C] space-y-1">
            {missingDisclosures.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Card>
      ) : null}

      {/* Main Spec Grid: Tuition + Academic + Language + Deadlines */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDD8DF] pb-3">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-[#8A263F]" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[#1B1720]">
                  Published Admissions &amp; Testing Rules
                </h3>
              </div>
              <span className="font-mono text-[11px] text-[#56505A]">
                Academic Year {program.academicYear}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 text-xs">
              <div className="rounded-md border border-[#DDD8DF] bg-[#F6F5F7] p-3.5 space-y-1">
                <p className="font-semibold text-[#1B1720]">Academic &amp; GPA Threshold</p>
                <p className="font-mono text-sm text-[#8A263F]">
                  {program.minGpa4Scale !== null
                    ? `Approx. ${program.minGpa4Scale.toFixed(2)} / 4.00 minimum`
                    : "Not fixed (Holistic evaluation)"}
                </p>
                <p className="text-[#47414C] leading-relaxed">
                  {program.academicRequirementSummary}
                </p>
              </div>

              <div className="rounded-md border border-[#DDD8DF] bg-[#F6F5F7] p-3.5 space-y-1">
                <p className="font-semibold text-[#1B1720]">English Proficiency</p>
                <p className="font-mono text-sm text-[#8A263F]">
                  {program.ieltsMin || program.toeflMin
                    ? `${program.ieltsMin ? `IELTS ${program.ieltsMin}` : ""}${program.ieltsMin && program.toeflMin ? " · " : ""}${program.toeflMin ? `TOEFL ${program.toeflMin}` : ""}`
                    : "Policy-dependent / Exemptible"}
                </p>
                <p className="text-[#47414C] leading-relaxed">{program.languagePolicyNotes}</p>
              </div>

              <div className="rounded-md border border-[#DDD8DF] bg-[#F6F5F7] p-3.5 space-y-1">
                <p className="font-semibold text-[#1B1720]">GRE / GMAT Policy</p>
                <p className="font-mono text-sm text-[#8A263F]">
                  {program.grePolicy.replace("_", " ").toUpperCase()}
                  {program.greMinQuant ? ` (Quant ${program.greMinQuant}+)` : ""}
                </p>
                <p className="text-[#47414C] leading-relaxed">{program.greNotes}</p>
              </div>

              <div className="rounded-md border border-[#DDD8DF] bg-[#F6F5F7] p-3.5 space-y-1">
                <p className="font-semibold text-[#1B1720]">
                  <CalendarClock className="inline h-3.5 w-3.5 mr-1 text-[#684657]" aria-hidden="true" />
                  Application Window &amp; Fee
                </p>
                <p className="font-mono text-sm text-[#8A263F]">
                  {deadlineCalc.formattedDate} ({!program.applicationDeadline && program.applicationStatus !== "rolling" ? "Status not verified" : program.applicationStatus})
                </p>
                <p className="text-[#47414C] leading-relaxed">{program.deadlineNotes}</p>
                {program.applicationFeeAmount !== null && program.applicationFeeCurrency ? (
                  <p className="text-[11px] font-mono text-[#56505A]">
                    Application fee: {formatMoney(program.applicationFeeAmount, program.applicationFeeCurrency)}
                  </p>
                ) : null}
              </div>
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDD8DF] pb-3">
              <h3 className="text-sm font-bold text-[#1B1720]">
                Tuition Schedule &amp; Currency Conversion
              </h3>
              <select
                aria-label="Convert program tuition display currency"
                value={displayCurrency}
                onChange={(e) => setDisplayCurrency(e.target.value as "ORIGINAL" | CurrencyCode)}
                className="h-8 rounded-md border border-[#C6C0C9] bg-[#FFFFFF] px-2.5 text-xs text-[#1B1720]"
              >
                <option value="ORIGINAL">Original ({program.currency})</option>
                <option value="USD">Convert to USD</option>
                <option value="INR">Convert to INR (₹)</option>
                <option value="EUR">Convert to EUR (€)</option>
                <option value="GBP">Convert to GBP (£)</option>
                <option value="CAD">Convert to CAD</option>
                <option value="CHF">Convert to CHF</option>
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 text-xs">
              <div>
                <p className="text-[#56505A]">Published Annual Tuition</p>
                <p className="text-[1.75rem] font-bold tracking-tight text-[#1B1720] mt-1">
                  {formatMoney(program.tuitionAnnualAmount, program.currency)}
                </p>
                {convertedTuition ? (
                  <p className="font-mono text-xs text-[#8A263F] mt-1">
                    ≈ {formatMoney(convertedTuition.amount, displayCurrency as CurrencyCode)} (Rate{" "}
                    {convertedTuition.effectiveRate}, {convertedTuition.rateDate})
                  </p>
                ) : null}
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-[#1B1720]">{program.feeCategory}</p>
                <p className="text-[#47414C] leading-relaxed">{program.tuitionNotes}</p>
              </div>
            </div>
          </Card>

          {/* Scholarships */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#DDD8DF] pb-3">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#684657]" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[#1B1720]">
                  Linked Scholarship Opportunities ({linkedScholarships.length})
                </h3>
              </div>
              <Link href="/scholarships" className="text-xs text-[#8A263F] hover:underline">
                Browse all scholarships
              </Link>
            </div>

            {linkedScholarships.length === 0 ? (
              <p className="text-xs text-[#47414C]">
                No program-tagged external fellowships stored here; inspect {country.name} national
                awards in the Scholarships directory.
              </p>
            ) : (
              <div className="space-y-3">
                {linkedScholarships.map((sch) => (
                  <div
                    key={sch.id}
                    className="rounded-md border border-[#DDD8DF] bg-[#F6F5F7] p-3.5 space-y-1"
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
                      Official link
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column: Inline Eligibility & Field-Level Source Provenance */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#DDD8DF] pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#8A263F]" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[#1B1720]">Your Eligibility Check</h3>
              </div>
              <Badge
                tone={
                  eligibility.status === "meets_minimum"
                    ? "verified"
                    : eligibility.status === "does_not_meet"
                      ? "alert"
                      : "partial"
                }
              >
                {eligibility.status.replaceAll("_", " ")}
              </Badge>
            </div>
            <p className="text-xs text-[#47414C] leading-relaxed">
              {eligibility.qualitativeGuidance}
            </p>
            <div className="space-y-2">
              {eligibility.criteria.map((c) => (
                <div
                  key={c.criterion}
                  className="rounded-md border border-[#DDD8DF] bg-[#F6F5F7] p-3 text-xs space-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#1B1720]">{c.criterion}</span>
                    <span className="font-mono text-[10.5px] uppercase text-[#56505A]">
                      {c.status}
                    </span>
                  </div>
                  <p className="text-[#47414C]">{c.explanation}</p>
                </div>
              ))}
            </div>
            {!userProfile ? (
              <Link href={`/auth?next=/programs/${program.slug}`} className="block pt-1">
                <Button size="sm" className="w-full">
                  Sign in to evaluate with your profile
                </Button>
              </Link>
            ) : null}
          </Card>

          <Card className="p-6 space-y-3">
            <h3 className="text-sm font-semibold text-[#1B1720] border-b border-[#DDD8DF] pb-2.5">
              Field-Level Source References
            </h3>
            <p className="text-xs text-[#56505A]">
              Organization: <strong className="text-[#1B1720]">{program.sourceOrganization}</strong> ·
              Last verified <span className="font-mono">{program.lastVerifiedDate}</span>
            </p>
            <div className="space-y-2 text-xs">
              {[
                { label: "Primary program & deadlines page", url: program.fieldSources?.deadlines ?? program.sourceUrl },
                { label: "Institutional tuition fee schedule", url: program.fieldSources?.tuition ?? university.tuitionScheduleUrl },
                { label: "Admissions requirements portal", url: program.fieldSources?.admissions ?? university.admissionsPortalUrl },
                { label: "English proficiency rules", url: program.fieldSources?.language ?? university.admissionsPortalUrl },
              ].map((link) => (
                <a
                  key={link.label}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-md border border-[#DDD8DF] px-3 py-2 text-[#8A263F] hover:bg-[#F6F5F7] transition-colors"
                >
                  <span>{link.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
