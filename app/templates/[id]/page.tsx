"use client";

import { createElement } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { DocumentPreview } from "@/components/preview/DocumentPreview";
import { getAllTemplates, getTemplateComponent, normalizeTemplateId } from "@/components/templates/TemplateRegistry";
import { Button } from "@/components/ui/button";
import { SAMPLE_RESUME } from "@/lib/sample-resume";
import { getDefaultTemplateConfig } from "@/lib/resume-layout";

export default function TemplatePreviewPage() {
  const { id: rawId } = useParams<{ id: string }>();
  const id = normalizeTemplateId(rawId);
  const meta = getAllTemplates().find((template) => template.id === id);

  return (
    <DocumentPreview
      title={meta?.name || "Template"}
      subtitle="Sample résumé"
      navigation={<Link className="app-text-link" href="/dashboard"><ArrowLeft size={15} aria-hidden="true" /> All templates</Link>}
      actions={<Button asChild className="app-primary"><Link href="/login">Use this template <ArrowRight aria-hidden="true" /></Link></Button>}
    >
      {createElement(getTemplateComponent(id), {
        resume: { ...SAMPLE_RESUME, templateId: id },
        config: getDefaultTemplateConfig(id),
      })}
    </DocumentPreview>
  );
}
