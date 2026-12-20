import { availabilityLabel, type PersonalInfo, type TemplateConfig } from "@/types/resume";

const ATS_VARIANTS = {
  "ats-001": "classic",
  "ats-002": "accent",
  "ats-003": "bold",
  "ats-004": "timeline",
  "ats-005": "executive",
  "ats-007": "editorial",
} as const;

type AtsTemplateId = keyof typeof ATS_VARIANTS;
export type AtsVariant = (typeof ATS_VARIANTS)[AtsTemplateId];

export function getAtsVariant(templateId?: string | null): AtsVariant {
  return templateId && Object.hasOwn(ATS_VARIANTS, templateId)
    ? ATS_VARIANTS[templateId as AtsTemplateId]
    : "classic";
}

export function getDefaultTemplateConfig(templateId?: string | null): TemplateConfig {
  const variant = getAtsVariant(templateId);
  return {
    primaryColor: "#1b2230",
    accentColor: "#a3585c",
    fontFamily: variant === "classic" ? "arial" : "source-sans-3",
    headerFontFamily: variant === "executive" ? "merriweather" : undefined,
    fontSize: "medium",
    lineSpacing: variant === "classic" ? "compact" : "normal",
  };
}

// Physical dimensions in points, shared by the A4 preview, PDF and DOCX.
export function getResumeLayout(variant: AtsVariant) {
  const classic = variant === "classic";
  return {
    horizontalMargin: classic ? 28 : 42,
    verticalMargin: classic ? 29 : 38,
    nameSize: variant === "bold" ? 23 : 20,
    headingSize: classic ? 11 : 10.5,
    bodySize: classic ? 9.5 : 10.5,
    secondarySize: classic ? 9 : 9.5,
    headingBefore: classic ? 9 : 12,
    headingAfter: classic ? 3 : 5,
    entryGap: classic ? 11 : 8,
    dateInset: 15,
    skillIndent: 100,
    bulletIndent: classic ? 18 : 13,
  };
}

const SECTION_LABELS: Record<string, string> = {
  workExperience: "Work Experience",
  education: "Education",
  skills: "Skills",
  certifications: "Certifications",
  languages: "Languages",
  projects: "Projects",
  awards: "Awards",
  references: "References",
};

export function getResumeSectionLabel(section: string, variant: AtsVariant): string | null {
  if (section === "personalInfo" || section === "customSections") return null;
  if (section === "summary") return variant === "classic" ? null : "Professional Summary";
  if (variant === "classic" && section === "workExperience") return "Experience";
  if (variant === "classic" && section === "skills") return "Technical Skills";
  return SECTION_LABELS[section] || section;
}

export const RESUME_SEPARATOR = " | ";
export const RESUME_LINK_COLOR = "#17568a";

function contactLink(value: string | undefined) {
  const text = value?.trim() || "";
  const url = /^https?:\/\//i.test(text) ? text : /^[\w-]+\.[\w-]+/.test(text) ? `https://${text}` : "";
  return {
    text: text.replace(/^https?:\/\//i, ""),
    href: url && URL.canParse(url) ? url : undefined,
  };
}

export function getResumeContacts(info: PersonalInfo): { text: string; href?: string }[] {
  return [
    { text: info.address },
    { text: info.email },
    { text: info.phone },
    contactLink(info.linkedin),
    contactLink(info.website),
    { text: availabilityLabel(info) },
  ].filter(({ text }) => text?.trim());
}
