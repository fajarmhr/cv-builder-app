import { NextRequest, NextResponse } from "next/server";
import { createId } from "@paralleldrive/cuid2";
import sharp from "sharp";
import { getUserId } from "@/lib/auth";
import { MAX_PHOTO_BYTES, MAX_PHOTO_PIXELS, uploadToStorage } from "@/lib/storage";
import { PayloadTooLargeError, readFormDataWithLimit } from "@/lib/utils/request-body";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const ALLOWED_FORMATS = ["jpeg", "png", "webp", "gif"];
const MAX_FORM_OVERHEAD = 64 * 1024;

export async function POST(request: NextRequest) {
  try {
    const userId = await getUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let formData: FormData;
    try {
      formData = await readFormDataWithLimit(request, MAX_PHOTO_BYTES + MAX_FORM_OVERHEAD);
    } catch (error) {
      return error instanceof PayloadTooLargeError
        ? NextResponse.json({ error: "File too large. Maximum 5MB" }, { status: 413 })
        : NextResponse.json({ error: "Invalid upload" }, { status: 400 });
    }
    const file = formData.get("photo");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid file type. Use JPG, PNG, WebP, or GIF" },
        { status: 400 }
      );
    }

    if (file.size > MAX_PHOTO_BYTES) {
      return NextResponse.json(
        { error: "File too large. Maximum 5MB" },
        { status: 413 }
      );
    }

    let buffer: Buffer;
    try {
      const image = sharp(new Uint8Array(await file.arrayBuffer()), { limitInputPixels: MAX_PHOTO_PIXELS });
      const { format } = await image.metadata();
      if (!format || !ALLOWED_FORMATS.includes(format)) throw new Error("Unsupported image format");
      buffer = await image.rotate().resize(1024, 1024, { fit: "inside", withoutEnlargement: true }).webp().toBuffer();
    } catch {
      return NextResponse.json({ error: "Invalid or oversized image" }, { status: 400 });
    }

    const objectPath = `photos/${userId}/${createId()}.webp`;
    const photoUrl = await uploadToStorage(objectPath, buffer, "image/webp");

    return NextResponse.json({ photoUrl });
  } catch (error) {
    console.error("Photo upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload photo" },
      { status: 500 }
    );
  }
}
