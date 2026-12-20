import { NextResponse } from "next/server";
import {
  isDemoModeEnabled,
  isGoogleOAuthConfigured,
  isPostgresConfigured,
  isSmtpConfigured,
  isSupabaseConfigured,
  isSupabaseStorageConfigured,
} from "@/lib/config/env";
import { getActiveDbDriverName } from "@/lib/db/adapter";
import { checkPostgresHealth, verifyPostgresSchema } from "@/lib/db/postgres";
import {
  getAllCountries,
  getAllEnrichedPrograms,
  getAllScholarships,
  getAllUniversities,
  getExchangeRates,
} from "@/lib/db/repositories/catalogue";

export async function GET() {
  try {
    const activeDriver = getActiveDbDriverName();
    const [countries, universities, programs, scholarships, rates, pgHealth, pgSchema] =
      await Promise.all([
        getAllCountries(),
        getAllUniversities(),
        getAllEnrichedPrograms(),
        getAllScholarships(),
        getExchangeRates(),
        isPostgresConfigured()
          ? checkPostgresHealth()
          : Promise.resolve({ configured: false, connected: false }),
        isPostgresConfigured()
          ? verifyPostgresSchema().catch(() => ({
              configured: true,
              valid: false,
              missingTables: ["schema_check_failed"],
            }))
          : Promise.resolve({ configured: false, valid: false, missingTables: [] as string[] }),
      ]);

    return NextResponse.json({
      status: "ok",
      driver: activeDriver,
      catalogue: {
        countries: countries.length,
        universities: universities.length,
        programs: programs.length,
        scholarships: scholarships.length,
      },
      integrations: {
        activeDriver,
        postgres: pgHealth,
        postgresSchemaValid: pgSchema.valid,
        rateLimitBackend: "database",
        supabaseAuth: isSupabaseConfigured(),
        googleOAuth: isGoogleOAuthConfigured(),
        supabaseStorage: isSupabaseStorageConfigured(),
        smtpEmail: isSmtpConfigured(),
        cronConfigured: Boolean(process.env.CRON_SECRET),
        fxRateDate: rates.USD.rateDate,
        demoMode: isDemoModeEnabled(),
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "error",
        error: err instanceof Error ? err.message : "Database initialization failed",
      },
      { status: 500 },
    );
  }
}
