"use client";

import { createElement, Suspense } from "react";
import { getTemplateComponent } from "@/components/templates/TemplateRegistry";
import { getDefaultTemplateConfig } from "@/lib/resume-layout";
import { SAMPLE_RESUME } from "@/lib/sample-resume";
import type { ResumeData } from "@/types/resume";

export function TemplateThumbnail({ templateId, resume }: {
  templateId: string;
  resume?: ResumeData | null;
}) {
  const source = resume?.personalInfo?.name?.trim() ? resume : SAMPLE_RESUME;

  return (
    <div className="relative aspect-[794/1123] w-full overflow-hidden rounded border bg-white" aria-hidden="true">
      <div className="pointer-events-none absolute top-0 left-0 h-[1123px] w-[794px] origin-top-left scale-[var(--thumb-scale,0.265)]">
        <Suspense fallback={<div className="h-full bg-[#f3f5f8] motion-safe:animate-pulse" />}>
          {createElement(getTemplateComponent(templateId), {
            resume: { ...source, templateId },
            config: resume?.templateConfig || getDefaultTemplateConfig(templateId),
          })}
        </Suspense>
      </div>
    </div>
  );
}
