import { NextRequest, NextResponse } from "next/server";
import { getPublishedResume } from "@/lib/public-resume";

// GET /api/public/resume/[token]
// Read-only resume data for an external portfolio. The token is the access key
// for one specific resume; content stays in sync as the owner updates it.
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const resume = await getPublishedResume(token);
  const headers = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
  if (!resume) return NextResponse.json({ error: "Not found" }, { status: 404, headers });

  const baseUrl = `${req.nextUrl.origin}/api/public/resume/${encodeURIComponent(token)}`;
  return NextResponse.json({
    resume,
    links: {
      data: baseUrl,
      previewPdf: `${baseUrl}/pdf`,
      downloadPdf: `${baseUrl}/pdf?download=1`,
      downloadDocx: `${baseUrl}/docx`,
    },
  }, { headers });
}
