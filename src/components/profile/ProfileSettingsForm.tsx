"use client";

import React, { useState } from "react";
import { Check, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, NativeSelect, Textarea } from "@/components/ui/Input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { Toast } from "@/components/ui/Toast";
import type { CountryRecord, DegreeLevel, GradingScale, UserProfile } from "@/types/domain";

export function ProfileSettingsForm({
  initialProfile,
  countries,
}: {
  initialProfile: UserProfile;
  countries: CountryRecord[];
}) {
  const [fullName, setFullName] = useState(initialProfile.fullName);
  const [educationLevel, setEducationLevel] = useState(initialProfile.educationLevel ?? "");
  const [academicBackground, setAcademicBackground] = useState(
    initialProfile.academicBackground ?? "",
  );
  const [gpaValue, setGpaValue] = useState(
    initialProfile.gpaValue !== null ? String(initialProfile.gpaValue) : "",
  );
  const [gpaScale, setGpaScale] = useState<GradingScale>(initialProfile.gpaScale);
  const [preferredDegree, setPreferredDegree] = useState<DegreeLevel>(
    initialProfile.preferredDegree ?? "master",
  );
  const [fieldOfStudy, setFieldOfStudy] = useState(initialProfile.fieldOfStudy ?? "");
  const [targetCountries, setTargetCountries] = useState<string[]>(initialProfile.targetCountries);
  const [targetIntake, setTargetIntake] = useState(initialProfile.targetIntake ?? "");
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
  const [greAwa, setGreAwa] = useState(
    initialProfile.greAwa !== null ? String(initialProfile.greAwa) : "",
  );
  const [workExperienceMonths, setWorkExperienceMonths] = useState(
    initialProfile.workExperienceMonths !== null ? String(initialProfile.workExperienceMonths) : "",
  );
  const [researchExperienceSummary, setResearchExperienceSummary] = useState(
    initialProfile.researchExperienceSummary ?? "",
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function toggleCountry(slug: string) {
    setTargetCountries((prev) =>
      prev.includes(slug) ? prev.filter((c) => c !== slug) : [...prev, slug],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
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
          greAwa: greAwa ? Number(greAwa) : null,
          workExperienceMonths: workExperienceMonths
            ? Math.round(Number(workExperienceMonths))
            : null,
          researchExperienceSummary: researchExperienceSummary.trim() || null,
          onboardingCompleted: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to save profile.");
        return;
      }
      setMessage("Profile updated. Eligibility checks and target matching refreshed.");
    } catch {
      setError("Network error while updating profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
      <div className="border-b border-[#DEE4ED] pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3555A8]">
          Student Record & Preferences
        </p>
        <h2 className="mt-1 font-serif text-3xl text-[#111827]">Profile & Settings</h2>
        <p className="mt-1 text-sm text-[#46546A]">
          Keep your grading scale, target intake, and test scores current to power honest eligibility rules.
        </p>
      </div>

      {error ? (
        <div className="rounded-md border border-[#EBCAC8] bg-[#F8E9E8] px-4 py-3 text-xs text-[#9E342D]">
          {error}
        </div>
      ) : null}

      <Tabs defaultValue="academic" className="space-y-4">
        <TabsList>
          <TabsTrigger value="academic">Academic Record</TabsTrigger>
          <TabsTrigger value="targets">Targets & Preferences</TabsTrigger>
          <TabsTrigger value="tests">Tests & Experience</TabsTrigger>
        </TabsList>

        <TabsContent value="academic">
          <Card className="p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#111827]">Account & Academic Record</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Full name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              <Input label="Email address" value={initialProfile.email} disabled />
              <Input
                label="Current education level"
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
              />
              <Input
                label="Field of study"
                value={fieldOfStudy}
                onChange={(e) => setFieldOfStudy(e.target.value)}
              />
              <Input
                label="GPA / Grade"
                type="number"
                step="0.01"
                value={gpaValue}
                onChange={(e) => setGpaValue(e.target.value)}
              />
              <NativeSelect
                label="Grading scale"
                value={gpaScale}
                onChange={(e) => setGpaScale(e.target.value as GradingScale)}
              >
                <option value="4.0">US / Standard 4.0</option>
                <option value="10.0">10.0 Scale</option>
                <option value="100">Percentage (0–100)</option>
                <option value="uk_class">UK Honours Classification</option>
                <option value="german_5">German 1.0–5.0</option>
                <option value="other">Other</option>
              </NativeSelect>
            </div>
            <Textarea
              label="Academic background"
              value={academicBackground}
              onChange={(e) => setAcademicBackground(e.target.value)}
            />
          </Card>
        </TabsContent>

        <TabsContent value="targets">
          <Card className="p-6 space-y-5">
            <h3 className="text-base font-semibold text-[#111827]">Admissions Targets & Budget</h3>
            <div className="grid gap-4 sm:grid-cols-3">
              <NativeSelect
                label="Preferred degree"
                value={preferredDegree}
                onChange={(e) => setPreferredDegree(e.target.value as DegreeLevel)}
              >
                <option value="bachelor">Bachelor&apos;s</option>
                <option value="master">Master&apos;s</option>
                <option value="phd">Doctoral / PhD</option>
              </NativeSelect>
              <Input
                label="Target intake"
                value={targetIntake}
                onChange={(e) => setTargetIntake(e.target.value)}
              />
              <Input
                label="Annual total budget (USD)"
                type="number"
                value={budgetAmountUsd}
                onChange={(e) => setBudgetAmountUsd(e.target.value)}
              />
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-[#46546A]">
                Target destinations ({targetCountries.length} selected)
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
                          : "border-[#DEE4ED] bg-[#FFFFFF] text-[#46546A] hover:border-[#C9D2E0]"
                      }`}
                    >
                      <span>{c.name}</span>
                      {active ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="tests">
          <Card className="p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#111827]">Test Scores & Experience</h3>
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="IELTS overall"
                type="number"
                step="0.5"
                value={ieltsScore}
                onChange={(e) => setIeltsScore(e.target.value)}
              />
              <Input
                label="TOEFL iBT"
                type="number"
                value={toeflScore}
                onChange={(e) => setToeflScore(e.target.value)}
              />
              <Input
                label="Work experience (months)"
                type="number"
                value={workExperienceMonths}
                onChange={(e) => setWorkExperienceMonths(e.target.value)}
              />
              <Input
                label="GRE Quant"
                type="number"
                value={greQuant}
                onChange={(e) => setGreQuant(e.target.value)}
              />
              <Input
                label="GRE Verbal"
                type="number"
                value={greVerbal}
                onChange={(e) => setGreVerbal(e.target.value)}
              />
              <Input
                label="GRE Analytical Writing"
                type="number"
                step="0.5"
                value={greAwa}
                onChange={(e) => setGreAwa(e.target.value)}
              />
            </div>
            <Textarea
              label="Research & professional experience summary"
              value={researchExperienceSummary}
              onChange={(e) => setResearchExperienceSummary(e.target.value)}
            />
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex items-center justify-between rounded-lg border border-[#DEE4ED] bg-[#FFFFFF] px-5 py-3.5">
        <span className="text-xs text-[#5D6B80]">
          Changes across all three tabs are saved together cleanly.
        </span>
        <Button type="submit" loading={saving}>
          <Save className="h-4 w-4" aria-hidden="true" />
          Save changes
        </Button>
      </div>

      <Toast message={message} onDismiss={() => setMessage(null)} />
    </form>
  );
}
