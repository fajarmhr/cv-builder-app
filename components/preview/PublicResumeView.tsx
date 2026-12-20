"use client";

import { createElement } from "react";
import { Download, FileText } from "lucide-react";
import { getTemplateComponent } from "@/components/templates/TemplateRegistry";
import { getDefaultTemplateConfig } from "@/lib/resume-layout";
import { Button } from "@/components/ui/button";
import type { PublicResumeData } from "@/types/resume";
import { DocumentPreview } from "./DocumentPreview";

export function PublicResumeView({ resume, base, name, role }: {
  resume: PublicResumeData;
  base: string;
  name: string;
  role: string;
}) {
  return (
    <DocumentPreview
      title={name}
      subtitle={role || "Shared résumé"}
      actions={(
        <>
          <Button asChild className="app-primary">
            <a href={`${base}/pdf?download=1`}><Download aria-hidden="true" /> Download PDF</a>
          </Button>
          <Button asChild variant="outline" className="min-h-10 bg-[var(--c-surface)]">
            <a href={`${base}/docx`}><FileText aria-hidden="true" /> DOCX</a>
          </Button>
        </>
      )}
    >
      {createElement(getTemplateComponent(resume.templateId), {
        resume,
        config: resume.templateConfig || getDefaultTemplateConfig(resume.templateId),
      })}
    </DocumentPreview>
  );
}
