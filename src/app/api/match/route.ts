import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/api/http";
import {
  getAllEnrichedPrograms,
  getExchangeRates,
} from "@/lib/db/repositories/catalogue";
import { getUserProfile } from "@/lib/db/repositories/users";
import { computeProgramMatches } from "@/lib/matching/engine";

export async function GET(request: Request) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(request.url);
  const respectCountryFilter = searchParams.get("scope") === "target_countries";

  const [profile, programs, rates] = await Promise.all([
    getUserProfile(auth.user.id),
    getAllEnrichedPrograms(),
    getExchangeRates(),
  ]);

  const scoped =
    respectCountryFilter && profile && profile.targetCountries.length > 0
      ? programs.filter((p) => profile.targetCountries.includes(p.country.slug))
      : programs;

  const matches = computeProgramMatches(profile, scoped, rates);

  return NextResponse.json({
    items: matches.slice(0, 60),
    totalEvaluated: scoped.length,
    disclaimer:
      "Compatibility scores reflect alignment between your recorded credentials/preferences and verified published thresholds—not admission probability or acceptance guarantees.",
  });
}
