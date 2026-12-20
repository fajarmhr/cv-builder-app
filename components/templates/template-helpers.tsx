/* eslint-disable @next/next/no-img-element */
import type {
  PublicResumeData,
  TemplateConfig,
  SectionId,
  CustomSection,
  Education,
  Skill,
} from "@/types/resume";
import { isCustomSectionId, getCustomSectionEntryId, normalizeWorkExperience } from "@/types/resume";
import type { ReactNode, CSSProperties } from "react";

// Per-section font-size scale (shared with the global font-size control).
export const FONT_SCALE_MAP: Record<string, number> = {
  small: 0.85,
  medium: 1,
  large: 1.15,
};

export const LINE_SPACING_MAP: Record<string, string> = {
  compact: "1.2",
  normal: "1.4",
  relaxed: "1.6",
};

// Wraps a rendered section so per-section font-size / line-spacing overrides
// apply. Font-size cascades through the --cv-scale CSS var;
// line-spacing through line-height. No wrapper is added when there's no override.
export function SectionFrame({
  sectionId,
  config,
  children,
}: {
  sectionId: string;
  config: TemplateConfig;
  children: ReactNode;
}) {
  const o = config.sectionStyles?.[sectionId as SectionId];
  if (!o || (!o.fontSize && !o.lineSpacing)) return <>{children}</>;
  const style: CSSProperties = {};
  if (o.fontSize) {
    (style as Record<string, unknown>)["--cv-scale"] = FONT_SCALE_MAP[o.fontSize] ?? 1;
  }
  if (o.lineSpacing) {
    const ls = LINE_SPACING_MAP[o.lineSpacing];
    style.lineHeight = ls;
    (style as Record<string, unknown>)["--line-spacing"] = ls;
  }
  return <div style={style}>{children}</div>;
}

/**
 * Accent colour blended toward white — the Accent template's heading band.
 * Returns a solid hex rather than rgba so the PDF and DOCX exports, which
 * both need an opaque fill, land on exactly the same colour as the preview.
 */
export function tintOnWhite(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  if (full.length !== 6 || Number.isNaN(n)) return "#ffffff";
  const mix = (c: number) => Math.round(255 + (c - 255) * alpha);
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255]
    .map((c) => mix(c).toString(16).padStart(2, "0"))
    .join("")}`;
}

export function formatDate(d: string): string {
  if (!d) return "";
  const [y, m] = d.split("-");
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const month = months[parseInt(m, 10) - 1] || m;
  return month ? `${month} ${y}` : y;
}

export function formatDateRange(start?: string, end?: string, isCurrent?: boolean): string {
  return [start && formatDate(start), isCurrent ? "Present" : end && formatDate(end)]
    .filter(Boolean)
    .join(" – ");
}

export function formatDegree(education: Education, classic: boolean): string {
  return [education.degree, education.fieldOfStudy].filter(Boolean).join(classic ? ", " : " in ");
}

export function getVisibleSections(resume: PublicResumeData) {
  const hidden = new Set<string>(resume.hiddenSections || []);
  const order = resume.sectionOrder || [];
  return order.filter((s) => !hidden.has(s));
}

/**
 * If a sectionOrder entry is a "custom:<id>" standalone card,
 * find the corresponding CustomSection entry.
 */
export function findCustomSection(resume: PublicResumeData, sectionOrderEntry: string): CustomSection | null {
  if (!isCustomSectionId(sectionOrderEntry)) return null;
  const entryId = getCustomSectionEntryId(sectionOrderEntry);
  return resume.customSections.find((cs) => cs.id === entryId) || null;
}

/** Feed copied items through the same section renderer as the source. */
export function resumeWithClonedSection<T extends PublicResumeData>(resume: T, section: CustomSection): T {
  if (!section.basedOn) return resume;
  return {
    ...resume,
    [section.basedOn]: section.basedOn === "workExperience"
      ? normalizeWorkExperience(section.items)
      : section.items || [],
  };
}

export { isCustomSectionId };

export function hasContent(resume: PublicResumeData, section: string): boolean {
  switch (section) {
    case "personalInfo": return !!resume.personalInfo;
    case "summary": return !!resume.summary;
    case "workExperience": return resume.workExperience.length > 0;
    case "education": return resume.education.length > 0;
    case "skills": return resume.skills.length > 0;
    case "certifications": return resume.certifications.length > 0;
    case "languages": return resume.languages.length > 0;
    case "projects": return resume.projects.length > 0;
    case "awards": return resume.awards.length > 0;
    case "references": return resume.references.length > 0;
    case "customSections": return resume.customSections.some((cs) => !cs.basedOn);
    default: return false;
  }
}

/** Bullet marker character from config style */
export function getBulletMarker(style?: TemplateConfig["bulletStyle"]): string {
  switch (style) {
    case "dash":   return "\u2013";  // –
    case "arrow":  return "\u25B8";  // ▸
    case "square": return "\u25AA";  // ▪
    case "none":   return "";
    case "disc":
    default:       return "\u2022";  // •
  }
}

/** Group skills by their optional category, preserving first-seen order. */
export function getSkillRows(skills: Skill[]): { category: string; text: string }[] {
  const groups = new Map<string, string[]>();
  for (const s of skills) {
    const category = (s.category || "").trim();
    const text = s.level && s.levelEnabled !== false ? `${s.name} (${s.level})` : s.name;
    const group = groups.get(category);
    if (group) group.push(text);
    else groups.set(category, [text]);
  }
  return [...groups].map(([category, items]) => ({ category, text: items.join(", ") }));
}

/** Preserve both saved bullet lists and legacy multiline descriptions. */
export function resolveResumeBullets(bullets?: string[], description?: string) {
  const lines = (bullets || []).filter(Boolean);
  if (lines.length || !description?.trim()) return { lines };
  const marker = /^\s*[•▸▪–*\-]\s*/m;
  if (!description.includes("\n") && !marker.test(description)) return { lines, paragraph: description };
  return { lines: description.split("\n").map((line) => line.replace(marker, "").trim()).filter(Boolean) };
}

export function BulletList({
  bullets,
  description,
  bulletStyle,
}: {
  bullets?: string[];
  description?: string;
  bulletStyle?: TemplateConfig["bulletStyle"];
}) {
  const { lines, paragraph } = resolveResumeBullets(bullets, description);
  if (paragraph) return <p className="mt-[1pt] whitespace-pre-line">{paragraph}</p>;
  if (lines.length === 0) return null;
  const marker = getBulletMarker(bulletStyle);

  return (
    <ul className="mt-[1.5pt] space-y-[1pt]" role="list">
      {lines.map((line, i) => (
        <li key={i} className={marker ? "relative pl-[var(--resume-bullet-indent)]" : undefined}>
          {marker && (
            <span className="absolute left-[calc(var(--resume-bullet-indent)-11pt)]" aria-hidden="true">
              {marker}
            </span>
          )}
          <span>{line}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Profile photo component for templates.
 * Shows a circular photo if photoUrl exists.
 */
export function ProfilePhoto({
  photoUrl,
  name,
  size = 64,
  className = "",
}: {
  photoUrl?: string;
  name?: string;
  size?: number;
  className?: string;
}) {
  if (!photoUrl) return null;

  return (
    <img
      src={photoUrl}
      alt={name || "Profile"}
      className={`rounded-full object-cover shrink-0 ${className}`}
      style={{ width: `${size}px`, height: `${size}px` }}
    />
  );
}
