import { NextResponse } from "next/server";
import { syncExchangeRates } from "@/lib/currency/sync";
import { requireCronOrAdmin } from "@/lib/security/cron";

async function handleSync(request: Request) {
  const auth = await requireCronOrAdmin(request);
  if (auth.errorResponse) return auth.errorResponse;

  const result = await syncExchangeRates();
  return NextResponse.json(
    {
      ok: result.ok,
      triggeredBy: auth.actor,
      provider: result.provider,
      rateDate: result.rateDate,
      ratesUpdated: result.ratesUpdated,
      fallbackUsed: result.fallbackUsed,
      error: result.error,
    },
    { status: result.ok ? 200 : 207 },
  );
}

export async function GET(request: Request) {
  return handleSync(request);
}

export async function POST(request: Request) {
  return handleSync(request);
}
