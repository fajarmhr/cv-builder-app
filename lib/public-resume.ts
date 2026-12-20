import { getDefaultTemplateConfig } from "@/lib/resume-layout";
import { prisma } from "@/lib/prisma";
import { parseResumeFromDb } from "@/lib/utils/api-helpers";
import { DEFAULT_SECTION_ORDER, isCustomSectionId } from "@/types/resume";
import type { PublicResumeData, ResumeData } from "@/types/resume";

const sectionIds = new Set<string>(DEFAULT_SECTION_ORDER);
const hexColor = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;

function safeColor(value: string, fallback: string) {
  return typeof value === "string" && hexColor.test(value) ? value : fallback;
}

export function projectPublicResume(resume: ResumeData): PublicResumeData {
  const hidden = new Set(Array.isArray(resume.hiddenSections) ? resume.hiddenSections : []);
  const sectionOrder = (Array.isArray(resume.sectionOrder) ? resume.sectionOrder : DEFAULT_SECTION_ORDER)
    .filter((id) => typeof id === "string" && (sectionIds.has(id) || isCustomSectionId(id)));
  const visible = new Set(sectionOrder.filter((id) => !hidden.has(id)));
  const config = resume.templateConfig;
  const defaults = getDefaultTemplateConfig(resume.templateId);

  return {
    title: resume.title,
    templateId: resume.templateId,
    templateConfig: config && {
      ...config,
      primaryColor: safeColor(config.primaryColor, defaults.primaryColor),
      accentColor: safeColor(config.accentColor, defaults.accentColor),
      sectionTitles: config.sectionTitles && Object.fromEntries(
        Object.entries(config.sectionTitles).filter(([id]) => visible.has(id)),
      ),
    },
    personalInfo: visible.has("personalInfo") ? resume.personalInfo : null,
    summary: visible.has("summary") ? resume.summary : null,
    workExperience: visible.has("workExperience") ? resume.workExperience : [],
    education: visible.has("education") ? resume.education : [],
    skills: visible.has("skills") ? resume.skills : [],
    certifications: visible.has("certifications") ? resume.certifications : [],
    languages: visible.has("languages") ? resume.languages : [],
    projects: visible.has("projects") ? resume.projects : [],
    awards: visible.has("awards") ? resume.awards : [],
    references: visible.has("references") ? resume.references : [],
    customSections: (Array.isArray(resume.customSections) ? resume.customSections : []).filter((section) => {
      if (!section || typeof section.id !== "string") return false;
      const id = `custom:${section.id}`;
      return visible.has(id) || (!section.basedOn && !hidden.has(id) && visible.has("customSections"));
    }),
    sectionOrder,
    hiddenSections: sectionOrder.filter((id) => hidden.has(id)),
    updatedAt: resume.updatedAt,
  };
}

export async function getPublishedResume(token: string): Promise<PublicResumeData | null> {
  const resume = await prisma.resume.findFirst({
    where: { shareToken: token, isPublished: true },
  });
  return resume ? projectPublicResume(parseResumeFromDb(resume)) : null;
}
