import { notFound } from "next/navigation";
import { PublicResumeView } from "@/components/preview/PublicResumeView";
import { getPublishedResume } from "@/lib/public-resume";

export const dynamic = "force-dynamic";

// Public, read-only résumé view. No auth — access is the token itself.
// Renders the live template (same as the editor preview) with PDF / DOCX
// download actions for third parties.

export default async function PublicResumePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const resume = await getPublishedResume(token);
  if (!resume) notFound();

  const info = resume.personalInfo;
  const legacyRole = info && "role" in info && typeof info.role === "string" ? info.role : "";

  return (
    <PublicResumeView
      resume={resume}
      base={`/api/public/resume/${encodeURIComponent(token)}`}
      name={info?.name || resume.title || "Résumé"}
      role={info?.title || legacyRole}
    />
  );
}
