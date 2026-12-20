"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { AvenirLogo } from "@/components/brand/AvenirLogo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, NativeSelect, Textarea } from "@/components/ui/Input";
import type { CountryRecord, DegreeLevel, GradingScale, UserProfile } from "@/types/domain";

export function OnboardingWizard({
  initialProfile,
  countries,
}: {
  initialProfile: UserProfile;
  countries: CountryRecord[];
}) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [educationLevel, setEducationLevel] = useState(initialProfile.educationLevel ?? "");
  const [academicBackground, setAcademicBackground] = useState(
    initialProfile.academicBackground ?? "",
  );
  const [gpaValue, setGpaValue] = useState(
    initialProfile.gpaValue !== null ? String(initialProfile.gpaValue) : "",
  );
  const [gpaScale, setGpaScale] = useState<GradingScale>(initialProfile.gpaScale ?? "4.0");
  const [preferredDegree, setPreferredDegree] = useState<DegreeLevel>(
    initialProfile.preferredDegree ?? "master",
  );
  const [fieldOfStudy, setFieldOfStudy] = useState(initialProfile.fieldOfStudy ?? "");
  const [targetCountries, setTargetCountries] = useState<string[]>(
    initialProfile.targetCountries ?? [],
  );
  const [targetIntake, setTargetIntake] = useState(initialProfile.targetIntake ?? "Autumn 2027");
  const [budgetAmountUsd, setBudgetAmountUsd] = useState(
    initialProfile.budgetAmountUsd !== null ? String(initialProfile.budgetAmountUsd) : "",
  );
  const [ieltsScore, setIeltsScore] = useState(
    initialProfile.ieltsScore !== null ? String(initialProfile.ieltsScore) : "",
  );
  const [toeflScore, setToeflScore] = useState(
    initialProfile.toeflScore !== null ? String(initialProfile.toeflScore) : "",
  );
  const [greQuant, setGreQuant] = useState(
    initialProfile.greQuant !== null ? String(initialProfile.greQuant) : "",
  );
  const [greVerbal, setGreVerbal] = useState(
    initialProfile.greVerbal !== null ? String(initialProfile.greVerbal) : "",
  );
  const [workExperienceMonths, setWorkExperienceMonths] = useState(
    initialProfile.workExperienceMonths !== null ? String(initialProfile.workExperienceMonths) : "",
  );
  const [researchExperienceSummary, setResearchExperienceSummary] = useState(
    initialProfile.researchExperienceSummary ?? "",
  );

  function toggleCountry(slug: string) {
    setTargetCountries((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug],
    );
  }

  async function saveProfile(skipAll = false) {
    setSaving(true);
    setError(null);

    const payload = skipAll
      ? { onboardingCompleted: true }
      : {
          educationLevel: educationLevel.trim() || null,
          academicBackground: academicBackground.trim() || null,
          gpaValue: gpaValue ? Number(gpaValue) : null,
          gpaScale,
          preferredDegree,
          fieldOfStudy: fieldOfStudy.trim() || null,
          targetCountries,
          targetIntake: targetIntake.trim() || null,
          budgetAmountUsd: budgetAmountUsd ? Math.round(Number(budgetAmountUsd)) : null,
          ieltsScore: ieltsScore ? Number(ieltsScore) : null,
          toeflScore: toeflScore ? Math.round(Number(toeflScore)) : null,
          greQuant: greQuant ? Math.round(Number(greQuant)) : null,
          greVerbal: greVerbal ? Math.round(Number(greVerbal)) : null,
          workExperienceMonths: workExperienceMonths
            ? Math.round(Number(workExperienceMonths))
            : null,
          researchExperienceSummary: researchExperienceSummary.trim() || null,
          onboardingCompleted: true,
        };

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to save profile.");
        setSaving(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while saving onboarding profile.");
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC] px-6 py-8">
      <header className="mx-auto max-w-3xl flex items-center justify-between">
        <Link href="/">
          <AvenirLogo />
        </Link>
        <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={() => saveProfile(true)}>
          Skip for now
        </Button>
      </header>

      <main className="mx-auto max-w-3xl py-10">
        <div className="mb-8">
          <div className="flex items-center justify-between text-xs font-medium text-[#4C5A70]">
            <span>Step {step} of 3 — Profile Setup</span>
            <span>All details can be edited later</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#DEE4ED]">
            <div
              className="h-full bg-[#244FD1] transition-all duration-300"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>
        </div>

        <Card className="p-6 sm:p-8">
          {error ? (
            <div
              role="alert"
              className="mb-5 rounded-md border border-[#EBCAC8] bg-[#F8E9E8] px-3.5 py-2.5 text-xs text-[#9E342D]"
            >
              {error}
            </div>
          ) : null}

          {step === 1 ? (
            <div className="space-y-5">
              <div>
                <h1 className="font-serif text-3xl text-[#111827]">Academic background</h1>
                <p className="mt-1 text-sm text-[#4C5A70]">
                  Used to evaluate minimum entry requirements and highlight grading scale differences.
                </p>
              </div>
              <Input
                label="Current education level"
                placeholder="e.g. Final-year BSc Computer Science, High School Senior, MSc Graduate"
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
              />
              <Textarea
                label="Academic background summary"
                placeholder="Major, key quantitative coursework, honours, or institution context"
                value={academicBackground}
                onChange={(e) => setAcademicBackground(e.target.value)}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="CGPA / GPA or Grade"
                  type="number"
                  step="0.01"
                  placeholder="e.g. 3.75 or 8.8"
                  value={gpaValue}
                  onChange={(e) => setGpaValue(e.target.value)}
                />
                <NativeSelect
                  label="Grading scale"
                  value={gpaScale}
                  onChange={(e) => setGpaScale(e.target.value as GradingScale)}
                >
                  <option value="4.0">US / Standard 4.0 Scale</option>
                  <option value="10.0">10.0 CGPA Scale</option>
                  <option value="100">Percentage (0–100)</option>
                  <option value="uk_class">UK Honours Classification</option>
                  <option value="german_5">German 1.0–5.0 Scale</option>
                  <option value="other">Other Scale</option>
                </NativeSelect>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-5">
              <div>
                <h1 className="font-serif text-3xl text-[#111827]">Study goals & budget</h1>
                <p className="mt-1 text-sm text-[#4C5A70]">
                  Tailors your dashboard, scholarship highlights, and financial planning defaults.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <NativeSelect
                  label="Preferred degree level"
                  value={preferredDegree}
                  onChange={(e) => setPreferredDegree(e.target.value as DegreeLevel)}
                >
                  <option value="bachelor">Bachelor&apos;s (Undergraduate)</option>
                  <option value="master">Master&apos;s (Postgraduate)</option>
                  <option value="phd">Doctoral (PhD / DPhil)</option>
                </NativeSelect>
                <Input
                  label="Primary field of study"
                  placeholder="e.g. Computer Science, Data Science, Architecture"
                  value={fieldOfStudy}
                  onChange={(e) => setFieldOfStudy(e.target.value)}
                />
              </div>

              <div>
                <p className="mb-2 text-xs font-medium tracking-wide text-[#4C5A70]">
                  Target study destinations
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {countries.map((c) => {
                    const active = targetCountries.includes(c.slug);
                    return (
                      <button
                        key={c.slug}
                        type="button"
                        onClick={() => toggleCountry(c.slug)}
                        className={`flex items-center justify-between rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                          active
                            ? "border-[#244FD1] bg-[#EDF2FF] text-[#244FD1]"
                            : "border-[#DEE4ED] bg-[#FFFFFF] text-[#4C5A70] hover:border-[#C9D2E0]"
                        }`}
                      >
                        <span className="truncate">{c.name}</span>
                        {active ? <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Target intake"
                  placeholder="e.g. Autumn 2027"
                  value={targetIntake}
                  onChange={(e) => setTargetIntake(e.target.value)}
                />
                <Input
                  label="Annual total budget (USD)"
                  type="number"
                  placeholder="e.g. 45000"
                  value={budgetAmountUsd}
                  onChange={(e) => setBudgetAmountUsd(e.target.value)}
                />
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-5">
              <div>
                <h1 className="font-serif text-3xl text-[#111827]">Test scores & experience</h1>
                <p className="mt-1 text-sm text-[#4C5A70]">
                  Leave blank if not yet taken — Avenir marks missing criteria honestly as pending.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="IELTS overall band (0–9)"
                  type="number"
                  step="0.5"
                  placeholder="e.g. 7.5"
                  value={ieltsScore}
                  onChange={(e) => setIeltsScore(e.target.value)}
                />
                <Input
                  label="TOEFL iBT total (0–120)"
                  type="number"
                  placeholder="e.g. 104"
                  value={toeflScore}
                  onChange={(e) => setToeflScore(e.target.value)}
                />
                <Input
                  label="GRE Quantitative (130–170)"
                  type="number"
                  placeholder="e.g. 166"
                  value={greQuant}
                  onChange={(e) => setGreQuant(e.target.value)}
                />
                <Input
                  label="GRE Verbal (130–170)"
                  type="number"
                  placeholder="e.g. 158"
                  value={greVerbal}
                  onChange={(e) => setGreVerbal(e.target.value)}
                />
              </div>
              <Input
                label="Relevant professional / internship experience (months)"
                type="number"
                placeholder="e.g. 12"
                value={workExperienceMonths}
                onChange={(e) => setWorkExperienceMonths(e.target.value)}
              />
              <Textarea
                label="Research & project highlights"
                placeholder="Theses, publications, laboratory work, or portfolio projects"
                value={researchExperienceSummary}
                onChange={(e) => setResearchExperienceSummary(e.target.value)}
              />
            </div>
          ) : null}

          <div className="mt-8 flex items-center justify-between border-t border-[#DEE4ED] pt-5">
            {step > 1 ? (
              <Button type="button" variant="secondary" onClick={() => setStep(step - 1)}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </Button>
            ) : (
              <span className="text-xs text-[#5D6B80]">Step {step} of 3</span>
            )}

            {step < 3 ? (
              <Button type="button" onClick={() => setStep(step + 1)}>
                Continue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button type="button" loading={saving} onClick={() => saveProfile(false)}>
                Save & open dashboard
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </Card>
      </main>
    </div>
  );
}
