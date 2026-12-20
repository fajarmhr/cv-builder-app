import { NextRequest, NextResponse } from "next/server";
import { getPublishedResume } from "@/lib/public-resume";
import { generatePdf, pdfFilename } from "@/lib/export/pdf-generator";
import { getDefaultTemplateConfig } from "@/lib/resume-layout";

// GET /api/public/resume/[token]/pdf
// Always renders the latest version of the shared resume.
// Add ?download=1 to force a download instead of inline display.
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;

    const resume = await getPublishedResume(token);
    if (!resume) return NextResponse.json({ error: "Not found" }, { status: 404, headers });

    const config = resume.templateConfig || getDefaultTemplateConfig(resume.templateId);
    const buffer = await generatePdf(resume, config, resume.templateId);

    const download = req.nextUrl.searchParams.get("download") === "1";
    const disposition = download ? "attachment" : "inline";

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        ...headers,
        "Content-Type": "application/pdf",
        "Content-Disposition": `${disposition}; filename="${pdfFilename(resume)}"`,
        "Access-Control-Expose-Headers": "Content-Disposition, Content-Type",
      },
    });
  } catch (error) {
    console.error("Public PDF error:", error);
    return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500, headers });
  }
}

const headers = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
