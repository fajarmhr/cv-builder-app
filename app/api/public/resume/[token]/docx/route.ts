import { NextResponse } from "next/server";
import { getPublishedResume } from "@/lib/public-resume";
import { docxFilename, generateDocx } from "@/lib/export/docx-generator";
import { getDefaultTemplateConfig } from "@/lib/resume-layout";

// GET /api/public/resume/[token]/docx
// Downloads the latest DOCX for a published resume.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;

    const resume = await getPublishedResume(token);
    if (!resume) return NextResponse.json({ error: "Not found" }, { status: 404, headers });

    const config = resume.templateConfig || getDefaultTemplateConfig(resume.templateId);
    const buffer = await generateDocx(resume, resume.templateId, config);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        ...headers,
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${docxFilename(resume)}"`,
        "Access-Control-Expose-Headers": "Content-Disposition, Content-Type",
      },
    });
  } catch (error) {
    console.error("Public DOCX error:", error);
    return NextResponse.json({ error: "Failed to generate DOCX" }, { status: 500, headers });
  }
}

const headers = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
