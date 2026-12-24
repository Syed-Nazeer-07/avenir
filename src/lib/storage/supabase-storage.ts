import { isSupabaseStorageConfigured } from "@/lib/config/env";

const BUCKET_NAME = "student-documents";

function getSupabaseStorageHeaders(contentType?: string): HeadersInit {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  const headers: Record<string, string> = {
    Authorization: `Bearer ${serviceKey}`,
    apikey: serviceKey,
  };
  if (contentType) {
    headers["Content-Type"] = contentType;
  }
  return headers;
}

function buildObjectUrl(storagePath: string): string {
  const baseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
  const cleanPath = storagePath.replace(/^\/+/, "").split("\\").join("/");
  const encodedPath = cleanPath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${baseUrl}/storage/v1/object/${BUCKET_NAME}/${encodedPath}`;
}

export function shouldUseSupabaseStorage(): boolean {
  return isSupabaseStorageConfigured();
}

export async function uploadPrivateSupabaseDocument(params: {
  storagePath: string;
  buffer: Buffer;
  mimeType: string;
}): Promise<{ ok: true; objectPath: string } | { ok: false; error: string }> {
  if (!isSupabaseStorageConfigured()) {
    return { ok: false, error: "Supabase private storage credentials are not configured." };
  }

  const url = buildObjectUrl(params.storagePath);
  const res = await fetch(url, {
    method: "POST",
    headers: {
      ...getSupabaseStorageHeaders(params.mimeType),
      "x-upsert": "true",
    },
    body: new Uint8Array(params.buffer),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    return {
      ok: false,
      error: `Supabase Storage upload failed (${res.status}): ${body.slice(0, 120)}`,
    };
  }

  return { ok: true, objectPath: params.storagePath.split("\\").join("/") };
}

export async function downloadPrivateSupabaseDocument(storagePath: string): Promise<Buffer | null> {
  if (!isSupabaseStorageConfigured()) return null;

  const url = buildObjectUrl(storagePath);
  const res = await fetch(url, {
    method: "GET",
    headers: getSupabaseStorageHeaders(),
  });

  if (!res.ok) return null;
  const arr = await res.arrayBuffer();
  return Buffer.from(arr);
}

export async function deletePrivateSupabaseDocument(storagePath: string): Promise<boolean> {
  if (!isSupabaseStorageConfigured()) return false;

  const url = buildObjectUrl(storagePath);
  const res = await fetch(url, {
    method: "DELETE",
    headers: getSupabaseStorageHeaders(),
  });
  return res.ok || res.status === 404;
}
