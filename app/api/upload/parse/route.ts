import { NextRequest, NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { extractTextFromPdf } from "@/lib/parser/pdf-parser";
import { extractTextFromDocx } from "@/lib/parser/docx-parser";
import { parseResumeText } from "@/lib/parser/structure-mapper";
import { PayloadTooLargeError, readFormDataWithLimit } from "@/lib/utils/request-body";

const MAX_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_FORM_OVERHEAD = 64 * 1024;

export async function POST(req: NextRequest) {
  try {
    const userId = await getUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let formData: FormData;
    try {
      formData = await readFormDataWithLimit(req, MAX_SIZE + MAX_FORM_OVERHEAD);
    } catch (error) {
      return error instanceof PayloadTooLargeError
        ? NextResponse.json({ error: "File too large (max 10MB)" }, { status: 413 })
        : NextResponse.json({ error: "Invalid upload" }, { status: 400 });
    }
    const file = formData.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!ext || !["pdf", "docx"].includes(ext)) {
      return NextResponse.json({ error: "Only PDF and DOCX files are allowed" }, { status: 400 });
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "File too large (max 10MB)" }, { status: 413 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    let rawText: string;
    try {
      rawText = ext === "pdf" ? await extractTextFromPdf(buffer) : await extractTextFromDocx(buffer);
    } catch {
      return NextResponse.json({ error: "Invalid document or document exceeds parsing limits" }, { status: 422 });
    }

    const parsed = parseResumeText(rawText);

    return NextResponse.json({ parsed, rawText });
  } catch (error) {
    console.error("Upload parse error:", error);
    return NextResponse.json({ error: "Failed to parse uploaded file" }, { status: 500 });
  }
}
