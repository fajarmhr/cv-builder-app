import type { ComponentType } from "react";
import type { PublicResumeData, TemplateConfig } from "@/types/resume";
import {
  AccentTemplate,
  BoldTemplate,
  ClassicTemplate,
  EditorialTemplate,
  ExecutiveTemplate,
  TimelineTemplate,
} from "./ats/AtsTemplate";

export interface TemplateProps {
  resume: PublicResumeData;
  config: TemplateConfig;
}

export interface TemplateMeta {
  id: string;
  name: string;
  category: string;
  description: string;
  layoutType: "single-column" | "two-column";
}

const TEMPLATE_MAP: Record<string, ComponentType<TemplateProps>> = {
  "ats-001": ClassicTemplate,
  "ats-002": AccentTemplate,
  "ats-003": BoldTemplate,
  "ats-004": TimelineTemplate,
  "ats-005": ExecutiveTemplate,
  "ats-007": EditorialTemplate,
};

const TEMPLATE_META: TemplateMeta[] = [
  {
    id: "ats-001",
    name: "Classic",
    category: "ATS",
    description: "Centered name, black section rules and compact spacing.",
    layoutType: "single-column",
  },
  {
    id: "ats-002",
    name: "Accent",
    category: "ATS",
    description: "Section headings in a tinted band. Contemporary and corporate.",
    layoutType: "single-column",
  },
  {
    id: "ats-003",
    name: "Bold",
    category: "ATS",
    description: "Oversized name over a heavy rule, headings underlined in accent.",
    layoutType: "single-column",
  },
  {
    id: "ats-004",
    name: "Timeline",
    category: "ATS",
    description: "Dates directly beneath entry titles and accented section headings.",
    layoutType: "single-column",
  },
  {
    id: "ats-005",
    name: "Executive",
    category: "ATS",
    description: "Serif headings and a double rule. Formal, for senior roles.",
    layoutType: "single-column",
  },
  {
    id: "ats-007",
    name: "Editorial",
    category: "ATS",
    description: "Role-first entries and section headings under fine rules.",
    layoutType: "single-column",
  },
];

export function getTemplateComponent(
  templateId: string
): ComponentType<TemplateProps> {
  return TEMPLATE_MAP[normalizeTemplateId(templateId)];
}

export function getAllTemplates(): TemplateMeta[] {
  return TEMPLATE_META;
}

/** Keep résumés using legacy IDs on the Classic layout. */
export function normalizeTemplateId(templateId: string | undefined | null): string {
  return templateId && Object.hasOwn(TEMPLATE_MAP, templateId) ? templateId : "ats-001";
}
