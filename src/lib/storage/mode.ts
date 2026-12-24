import { isProductionRuntime, isSupabaseStorageConfigured } from "@/lib/config/env";
import { getActiveDbDriverName } from "@/lib/db/adapter";
import { MAX_DOCUMENT_BYTES } from "@/lib/storage/documents";
import { DATABASE_DOCUMENT_QUOTA, HOSTED_DOCUMENT_BYTES } from "@/lib/storage/policy";

export function getDocumentStoragePolicy() {
  const driver = getActiveDbDriverName();
  const mode = isSupabaseStorageConfigured() ? "supabase" :
    driver === "postgres" ? "database" :
    isProductionRuntime() && process.env.VERCEL === "1" ? "unavailable" : "filesystem";
  return {
    mode,
    maximumBytes: mode === "database" || process.env.VERCEL === "1" ? HOSTED_DOCUMENT_BYTES : MAX_DOCUMENT_BYTES,
    accountQuota: mode === "database" ? DATABASE_DOCUMENT_QUOTA : null,
  } as const;
}
