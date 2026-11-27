import sharp from "sharp";
import { getStoredPhotoUrl, MAX_PHOTO_BYTES, MAX_PHOTO_PIXELS } from "@/lib/storage";
import { readBodyWithLimit } from "@/lib/utils/request-body";

/** Word and react-pdf both receive a supported PNG with the preview's circular crop. */
export async function loadExportPhoto(url?: string): Promise<Buffer | undefined> {
  const photoUrl = getStoredPhotoUrl(url);
  if (!photoUrl) return undefined;

  try {
    const response = await fetch(photoUrl, {
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      await response.body?.cancel();
      return undefined;
    }

    const bytes = await readBodyWithLimit(response, MAX_PHOTO_BYTES);
    const image = sharp(bytes, { limitInputPixels: MAX_PHOTO_PIXELS });
    const { format } = await image.metadata();
    if (format !== "jpeg" && format !== "png" && format !== "webp" && format !== "gif") return undefined;

    return await image
      .rotate()
      .resize(168, 168, { fit: "cover" })
      .ensureAlpha()
      .composite([{
        input: Buffer.from('<svg width="168" height="168"><circle cx="84" cy="84" r="84" fill="white"/></svg>'),
        blend: "dest-in",
      }])
      .png()
      .toBuffer();
  } catch {
    return undefined;
  }
}
