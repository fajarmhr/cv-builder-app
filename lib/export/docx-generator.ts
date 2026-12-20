import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  LineRuleType,
  Packer,
  Paragraph,
  Tab,
  TabStopType,
  TextRun,
  UnderlineType,
} from "docx";
import { formatGpa, type PublicResumeData, type TemplateConfig, type Project, type SectionId } from "@/types/resume";
import { getResumeContacts, getResumeSectionLabel, RESUME_LINK_COLOR, RESUME_SEPARATOR } from "@/lib/resume-layout";
import {
  findCustomSection,
  formatDate,
  formatDateRange,
  formatDegree,
  getBulletMarker,
  getSkillRows,
  getVisibleSections,
  isCustomSectionId,
  resolveResumeBullets,
  resumeWithClonedSection,
} from "@/components/templates/template-helpers";
import { getDocxStyles, type DocxStyleConfig } from "./docx-styles";
import { loadExportFonts } from "./template-fonts";
import { loadExportPhoto } from "./profile-photo";

const PAGE_WIDTH = 11906;
const PAGE_HEIGHT = 16838;
const META_COLOR = "444444";
const BULLET_REF = "resume-bullets";

function buildNumberingConfig(variants: DocxStyleConfig[]) {
  const stylesBySize = new Map(variants.map((styles) => [styles.normalSize, styles]));
  return {
    config: [...stylesBySize.values()].map((styles) => ({
      reference: `${BULLET_REF}-${styles.normalSize}`,
      levels: [
        {
          level: 0,
          format: LevelFormat.BULLET,
          text: getBulletMarker(styles.bulletStyle) || "•",
          alignment: AlignmentType.LEFT,
          style: {
            paragraph: { indent: { left: styles.layout.bulletIndent * 20, hanging: 220 } },
            run: { font: styles.fontFamily, size: styles.normalSize },
          },
        },
      ],
    })),
  };
}

function bulletBlock(bullets: string[] | undefined, description: string | undefined, styles: DocxStyleConfig): Paragraph[] {
  const { lines, paragraph } = resolveResumeBullets(bullets, description);
  if (paragraph) {
    return [new Paragraph({
      children: [new TextRun({ text: paragraph, size: styles.normalSize, font: styles.fontFamily })],
      spacing: { before: 20, after: 0, line: styles.spacing.line, lineRule: LineRuleType.EXACT },
    })];
  }
  return lines.map((line) => new Paragraph({
    children: [new TextRun({ text: line, size: styles.normalSize, font: styles.fontFamily })],
    numbering: styles.bulletStyle === "none" ? undefined : {
      reference: `${BULLET_REF}-${styles.normalSize}`,
      level: 0,
    },
    spacing: { before: 20, after: 0, line: styles.spacing.line, lineRule: LineRuleType.EXACT },
  }));
}

function sectionHeading(title: string, styles: DocxStyleConfig): Paragraph {
  const { variant, accentColor } = styles;
  const border = {
    classic: { bottom: { style: BorderStyle.SINGLE, size: 16, color: "000000", space: 0 } },
    accent: { left: { style: BorderStyle.SINGLE, size: 20, color: accentColor, space: 5 } },
    bold: {},
    timeline: { left: { style: BorderStyle.SINGLE, size: 16, color: accentColor, space: 5 } },
    executive: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "d5d9df", space: 2 } },
    editorial: { top: { style: BorderStyle.SINGLE, size: 6, color: accentColor, space: 3 } },
  }[variant];
  return new Paragraph({
    children: [new TextRun({
      text: variant === "editorial" ? title : title.toUpperCase(),
      bold: true,
      size: styles.heading2Size,
      font: styles.headerBoldFontFamily,
      color: styles.headingTextColor,
      underline: variant === "bold" ? { type: UnderlineType.THICK, color: accentColor } : undefined,
    })],
    heading: HeadingLevel.HEADING_2,
    spacing: {
      before: styles.layout.headingBefore * 20,
      after: styles.layout.headingAfter * 20,
      line: Math.round(styles.heading2Size * 12) + (styles.headingShading ? 100 : 0),
      lineRule: LineRuleType.EXACT,
    },
    keepNext: true,
    keepLines: true,
    shading: styles.headingShading ? { fill: styles.headingShading } : undefined,
    border,
  });
}

function wrapSection(label: string | null, body: Paragraph[], styles: DocxStyleConfig): Paragraph[] {
  if (!body.length) return [];
  return label ? [sectionHeading(label, styles), ...body] : body;
}

function renderPersonalInfo(resume: PublicResumeData, styles: DocxStyleConfig, photo?: Buffer): Paragraph[] {
  const info = resume.personalInfo;
  if (!info) return [];

  const classic = styles.variant === "classic";
  const contacts = getResumeContacts(info);
  const name = info.name ? [new TextRun({
    text: info.name,
    bold: true,
    size: styles.titleSize,
    font: styles.headerBoldFontFamily,
    color: styles.headingTextColor,
  })] : [];
  const title = info.title ? [new TextRun({
    text: info.title, bold: true, size: styles.normalSize, font: styles.boldFontFamily,
  })] : [];
  const contact = contacts.flatMap(({ text, href }, index) => {
    const prefix = index ? [new TextRun({ text: RESUME_SEPARATOR, size: styles.subSize, font: styles.fontFamily })] : [];
    const run = new TextRun({
      text,
      size: styles.subSize,
      font: styles.fontFamily,
      color: href ? RESUME_LINK_COLOR.slice(1) : classic ? "000000" : META_COLOR,
      underline: href ? { type: UnderlineType.SINGLE } : undefined,
    });
    return [...prefix, href ? new ExternalHyperlink({ link: href, children: [run] }) : run];
  });

  const lines = (classic ? [name, contact, title] : [name, title, contact]).filter((line) => line.length > 0);
  const ruleAfter = styles.variant === "bold" && contact.length > 0 ? lines.length - 2 : lines.length - 1;
  const paragraphs = lines.map((children, index) => new Paragraph({
    children,
    alignment: styles.headerAlign,
    heading: children === name ? HeadingLevel.TITLE : undefined,
    keepNext: index < lines.length - 1,
    keepLines: true,
    spacing: {
      before: index > 0 ? 30 : 0,
      after: index === lines.length - 1 ? (classic ? 80 : 100) : index === ruleAfter ? 80 : 0,
      line: children === name ? Math.round(styles.titleSize * 11.5) : styles.spacing.line,
      lineRule: LineRuleType.EXACT,
    },
    border: index === ruleAfter && styles.headerRuleSize ? {
      bottom: {
        style: styles.variant === "executive" ? BorderStyle.DOUBLE : BorderStyle.SINGLE,
        size: styles.headerRuleSize,
        color: styles.headerRuleColor,
      },
    } : undefined,
  }));

  if (photo) {
    const photoSize = classic ? 56 : 52;
    paragraphs.unshift(new Paragraph({
      alignment: styles.headerAlign,
      keepNext: paragraphs.length > 0,
      spacing: { line: photoSize * 15, lineRule: LineRuleType.AT_LEAST, after: 100 },
      children: [new ImageRun({
        type: "png",
        data: photo,
        transformation: { width: photoSize, height: photoSize },
        altText: { name: info.name || "Profile photo", description: "Profile photo", title: "Profile photo" },
      })],
    }));
  }
  return paragraphs;
}

function renderSummary(summary: string | null, styles: DocxStyleConfig): Paragraph[] {
  if (!summary) return [];
  return [
    new Paragraph({
      children: summary.split("\n").map((line, i) => new TextRun({
        text: line, size: styles.normalSize, font: styles.fontFamily, break: i > 0 ? 1 : undefined,
      })),
      spacing: { after: 0, line: styles.spacing.line, lineRule: LineRuleType.EXACT },
    }),
  ];
}

function entryHeading(title: string, date: string, styles: DocxStyleConfig, {
  bold = true,
  italicDate = false,
  keepNext = false,
  before = 0,
} = {}): Paragraph {
  const rightAligned = styles.variant === "classic" && !!date;
  return new Paragraph({
    children: [
      new TextRun({ text: title, bold, size: styles.normalSize, font: bold ? styles.boldFontFamily : styles.fontFamily }),
      ...(date ? [new TextRun({
        children: rightAligned ? [new Tab(), date] : [title ? RESUME_SEPARATOR + date : date],
        italics: italicDate && rightAligned,
        size: styles.subSize,
        font: styles.fontFamily,
        color: META_COLOR,
      })] : []),
    ],
    tabStops: rightAligned ? [{
      type: TabStopType.RIGHT,
      position: PAGE_WIDTH - styles.margins.left - styles.margins.right - styles.layout.dateInset * 20,
    }] : undefined,
    spacing: { before, after: 0, line: styles.spacing.line, lineRule: LineRuleType.EXACT },
    keepLines: true,
    keepNext,
  });
}

function entryDetail(text: string, styles: DocxStyleConfig, italic = false, keepNext = false): Paragraph {
  return new Paragraph({
    children: [new TextRun({
      text,
      italics: italic,
      size: italic ? styles.normalSize : styles.subSize,
      font: styles.fontFamily,
      color: italic ? "000000" : META_COLOR,
    })],
    spacing: { after: 0, line: styles.spacing.line, lineRule: LineRuleType.EXACT },
    keepNext,
  });
}

function renderWorkExperience(resume: PublicResumeData, styles: DocxStyleConfig): Paragraph[] {
  const roleFirst = styles.variant === "timeline" || styles.variant === "editorial";
  const classic = styles.variant === "classic";
  const out: Paragraph[] = [];
  for (const [index, experience] of resume.workExperience.entries()) {
    const gap = index > 0 ? styles.layout.entryGap * 20 : 0;
    const showCompany = !!experience.company && (!roleFirst || !experience.positions.length);
    if (showCompany) {
      out.push(entryHeading(experience.company, "", styles, { before: gap, keepNext: experience.positions.length > 0 }));
    }
    for (const [i, position] of experience.positions.entries()) {
      const date = formatDateRange(position.startDate, position.endDate, position.isCurrent);
      const bullets = bulletBlock(position.bullets, position.description, styles);
      const before = i > 0 ? 60 : showCompany ? 0 : gap;
      if (roleFirst) {
        const meta = [experience.company, date].filter(Boolean).join(RESUME_SEPARATOR);
        if (position.title || !meta) out.push(entryHeading(position.title, "", styles, { before, keepNext: !!meta || bullets.length > 0 }));
        if (meta) out.push(entryDetail(meta, styles, false, bullets.length > 0));
      } else {
        out.push(entryHeading(position.title, date, styles, { bold: !classic, italicDate: classic, before, keepNext: bullets.length > 0 }));
      }
      out.push(...bullets);
    }
  }
  return out;
}

function renderEducation(resume: PublicResumeData, styles: DocxStyleConfig): Paragraph[] {
  const roleFirst = styles.variant === "timeline" || styles.variant === "editorial";
  const classic = styles.variant === "classic";
  return resume.education.flatMap((education, index) => {
    const date = formatDateRange(education.startDate, education.endDate);
    const degree = formatDegree(education, classic);
    const gpa = formatGpa(education);
    const detail = classic
      ? [degree, gpa && `GPA: ${gpa}`].filter(Boolean).join(" · ")
      : [roleFirst ? education.institution : degree, date, gpa && `GPA: ${gpa}`].filter(Boolean).join(RESUME_SEPARATOR);
    return [
      entryHeading(roleFirst ? degree : education.institution, classic ? date : "", styles, {
        before: index > 0 ? styles.layout.entryGap * 20 : 0,
        keepNext: !!detail,
      }),
      ...(detail ? [entryDetail(detail, styles, classic)] : []),
    ];
  });
}

function renderSkills(resume: PublicResumeData, styles: DocxStyleConfig): Paragraph[] {
  return getSkillRows(resume.skills).map(({ category, text }, index) => {
    const aligned = styles.variant === "classic" && !!category;
    const indent = styles.layout.skillIndent * 20;
    return new Paragraph({
      children: [
        ...(category ? [new TextRun({
          text: aligned ? category : `${category}: `,
          bold: true,
          size: styles.normalSize,
          font: styles.boldFontFamily,
        })] : []),
        new TextRun({
          children: aligned ? [new Tab(), text] : [text],
          size: styles.normalSize,
          font: styles.fontFamily,
        }),
      ],
      tabStops: aligned ? [{ position: indent, type: TabStopType.LEFT }] : undefined,
      indent: aligned ? { left: indent, hanging: indent } : undefined,
      spacing: { before: index > 0 ? 50 : 0, after: 0, line: styles.spacing.line, lineRule: LineRuleType.EXACT },
    });
  });
}

function renderCertifications(resume: PublicResumeData, styles: DocxStyleConfig): Paragraph[] {
  if (!resume.certifications.length) return [];
  const paragraphs: Paragraph[] = [];
  for (const c of resume.certifications) {
    paragraphs.push(
      new Paragraph({
        children: [
          new TextRun({ text: c.name, bold: true, size: styles.normalSize, font: styles.boldFontFamily }),
          ...(c.issuer ? [new TextRun({ text: ` — ${c.issuer}`, size: styles.normalSize, font: styles.fontFamily, color: "555555" })] : []),
          ...(c.date ? [new TextRun({ text: ` (${formatDate(c.date)})`, size: styles.normalSize, font: styles.fontFamily, color: "000000" })] : []),
        ],
        spacing: { line: styles.spacing.line, lineRule: LineRuleType.EXACT, after: c.credentialId ? 20 : 40 },
      })
    );
    if (c.credentialId) {
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({ text: `Credential ID: ${c.credentialId}`, size: styles.subSize, font: styles.fontFamily, color: "555555" }),
          ],
          spacing: { line: styles.spacing.line, lineRule: LineRuleType.EXACT, after: 40 },
        })
      );
    }
  }
  return paragraphs;
}

function renderLanguages(resume: PublicResumeData, styles: DocxStyleConfig): Paragraph[] {
  if (!resume.languages.length) return [];
  return [
    new Paragraph({
      children: [
        new TextRun({
          text: resume.languages.map((l) => `${l.language}${l.proficiency ? ` (${l.proficiency})` : ""}`).join(", "),
          size: styles.normalSize,
          font: styles.fontFamily,
        }),
      ],
      spacing: { line: styles.spacing.line, lineRule: LineRuleType.EXACT, after: 0 },
    }),
  ];
}

function renderProjects(projects: Project[], styles: DocxStyleConfig): Paragraph[] {
  return projects.flatMap((project, index) => {
    const date = formatDateRange(project.startDate, project.endDate, project.isCurrent);
    const separateDate = styles.variant === "timeline" && !!date;
    const bullets = bulletBlock(undefined, project.description, styles);
    const technologies = project.technologies?.length ? `Tech: ${project.technologies.join(", ")}` : "";
    return [
      entryHeading(project.name, separateDate ? "" : date, styles, {
        before: index > 0 ? styles.layout.entryGap * 20 : 0,
        keepNext: separateDate || bullets.length > 0 || !!technologies,
      }),
      ...(separateDate ? [entryDetail(date, styles, false, bullets.length > 0 || !!technologies)] : []),
      ...bullets,
      ...(technologies ? [entryDetail(technologies, styles)] : []),
    ];
  });
}

function renderAwards(resume: PublicResumeData, styles: DocxStyleConfig): Paragraph[] {
  return resume.awards.map((award) => new Paragraph({
    children: [
      new TextRun({ text: award.title, bold: true, size: styles.normalSize, font: styles.boldFontFamily }),
      new TextRun({
        text: `${award.issuer ? ` — ${award.issuer}` : ""}${award.date ? ` (${formatDate(award.date)})` : ""}`,
        size: styles.normalSize, font: styles.fontFamily,
      }),
    ],
    spacing: { line: styles.spacing.line, lineRule: LineRuleType.EXACT, after: 60 },
  }));
}

function renderReferences(resume: PublicResumeData, styles: DocxStyleConfig): Paragraph[] {
  return resume.references.map((reference) => new Paragraph({
    children: [
      new TextRun({ text: reference.name, bold: true, size: styles.normalSize, font: styles.boldFontFamily }),
      new TextRun({
        text: `${reference.position ? `, ${reference.position}` : ""}${reference.company ? ` at ${reference.company}` : ""}${reference.email ? ` — ${reference.email}` : ""}${reference.phone ? ` | ${reference.phone}` : ""}`,
        size: styles.normalSize, font: styles.fontFamily,
      }),
    ],
    spacing: { line: styles.spacing.line, lineRule: LineRuleType.EXACT, after: 60 },
  }));
}

function renderCustomSections(
  resume: PublicResumeData,
  styles: DocxStyleConfig
): Paragraph[] {
  // Only render plain custom sections (exclude cloned sections which have basedOn set)
  const plainSections = resume.customSections.filter((s) => !s.basedOn);
  if (!plainSections.length) return [];
  const out: Paragraph[] = [];
  for (const s of plainSections) {
    out.push(
      ...wrapSection(s.title, renderSummary(s.content, styles), styles)
    );
  }
  return out;
}


const SECTION_RENDERERS: Record<
  string,
  (resume: PublicResumeData, styles: DocxStyleConfig) => Paragraph[]
> = {
  personalInfo: renderPersonalInfo,
  summary: (r, s) => renderSummary(r.summary, s),
  workExperience: renderWorkExperience,
  education: renderEducation,
  skills: renderSkills,
  certifications: renderCertifications,
  languages: renderLanguages,
  projects: (resume, styles) => renderProjects(resume.projects, styles),
  awards: renderAwards,
  references: renderReferences,
  customSections: renderCustomSections,
};

export async function generateDocx(
  resume: PublicResumeData,
  templateId: string,
  config: TemplateConfig
): Promise<Buffer> {
  const [exportFonts, photo] = await Promise.all([
    loadExportFonts(config),
    loadExportPhoto(resume.personalInfo?.photoUrl),
  ]);
  const styles = getDocxStyles(config, templateId);

  // Per-section font-size / line-spacing overrides: a section value replaces
  // the global one for that section, mirroring <SectionFrame> in the preview.
  const styleCache = new Map<string, DocxStyleConfig>();
  const stylesFor = (sectionId: string): DocxStyleConfig => {
    const o = config.sectionStyles?.[sectionId as SectionId];
    if (!o || (!o.fontSize && !o.lineSpacing)) return styles;
    const fontSize = o.fontSize ?? config.fontSize;
    const lineSpacing = o.lineSpacing ?? config.lineSpacing;
    const key = `${fontSize}|${lineSpacing}`;
    let cached = styleCache.get(key);
    if (!cached) {
      cached = getDocxStyles({ ...config, fontSize, lineSpacing }, templateId);
      styleCache.set(key, cached);
    }
    return cached;
  };

  const children: Paragraph[] = [];

  for (const sectionId of getVisibleSections(resume)) {
    // Handle standalone custom section cards ("custom:<id>")
    if (isCustomSectionId(sectionId)) {
      const cs = findCustomSection(resume, sectionId);
      if (cs) {
        const label = cs.title || "Untitled";
        // Cloned section with structured items
        if (cs.basedOn && cs.items?.length) {
          const cloneStyles = stylesFor(cs.basedOn);
          const body = SECTION_RENDERERS[cs.basedOn]?.(resumeWithClonedSection(resume, cs), cloneStyles) || [];
          children.push(...wrapSection(label, body, cloneStyles));
        } else if (cs.content) {
          const customStyles = stylesFor(cs.basedOn || "customSections");
          children.push(...wrapSection(label, renderSummary(cs.content, customStyles), customStyles));
        }
      }
      continue;
    }

    const renderer = SECTION_RENDERERS[sectionId];
    if (!renderer) continue;

    const sectionStyles = stylesFor(sectionId);
    const body = sectionId === "personalInfo"
      ? renderPersonalInfo(resume, sectionStyles, photo)
      : renderer(resume, sectionStyles);
    if (!body.length) continue;

    const label = sectionId === "personalInfo" || sectionId === "customSections"
      ? null
      : config.sectionTitles?.[sectionId as SectionId] || getResumeSectionLabel(sectionId, sectionStyles.variant);

    children.push(...wrapSection(label, body, sectionStyles));
  }

  const doc = new Document({
    // Font names also become package part names. OPC part names cannot contain spaces.
    fonts: exportFonts.map((font) => ({ ...font, name: font.name.replace(/\s/g, "") })),
    styles: {
      default: {
        document: {
          run: { font: styles.fontFamily, size: styles.normalSize },
          paragraph: { spacing: { after: 0, line: styles.spacing.line, lineRule: LineRuleType.EXACT } },
        },
      },
    },
    numbering: buildNumberingConfig([styles, ...styleCache.values()]),
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: styles.margins.top,
              right: styles.margins.right,
              bottom: styles.margins.bottom,
              left: styles.margins.left,
            },
            size: {
              width: PAGE_WIDTH,
              height: PAGE_HEIGHT,
            },
          },
        },
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  return Buffer.from(buffer);
}

export function docxFilename(resume: PublicResumeData): string {
  const safe = (resume.personalInfo?.name || resume.title || "Resume")
    .replace(/[^a-zA-Z0-9_\- ]/g, "")
    .trim()
    .replace(/\s+/g, "_");
  return `CV_${safe || "Resume"}.docx`;
}
