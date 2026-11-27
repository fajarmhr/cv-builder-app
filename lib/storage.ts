import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "cv-assets";
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const MAX_PHOTO_PIXELS = 24_000_000;

let cached: ReturnType<typeof createClient> | null = null;

export function getStoredPhotoUrl(value: unknown, ownerId?: string): URL | null {
  if (typeof value !== "string" || !SUPABASE_URL) return null;

  try {
    const base = new URL(SUPABASE_URL);
    const url = new URL(value);
    if (url.origin !== base.origin || url.username || url.password || url.search || url.hash) return null;
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;

    const prefix = `${base.pathname.replace(/\/$/, "")}/storage/v1/object/public/${encodeURIComponent(STORAGE_BUCKET)}/photos/`;
    if (!url.pathname.startsWith(prefix)) return null;

    const photo = /^([a-z0-9_-]+)\/[a-z0-9]+\.(?:jpe?g|png|webp|gif)$/i.exec(url.pathname.slice(prefix.length));
    if (!photo || (ownerId !== undefined && photo[1] !== ownerId)) return null;
    return url;
  } catch {
    return null;
  }
}

function getClient() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      "Supabase storage is not configured (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)"
    );
  }
  if (!cached) {
    cached = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });
  }
  return cached;
}

/** Upload a file to the storage bucket and return its public URL. */
export async function uploadToStorage(
  objectPath: string,
  body: Buffer | Uint8Array,
  contentType: string
): Promise<string> {
  const supabase = getClient();
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(objectPath, body, { contentType });

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(objectPath);
  return data.publicUrl;
}
