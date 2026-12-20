import { Fragment } from "react";
import {
  Document,
  Page,
  View,
  Text,
  Link,
  Image as PdfImage,
  StyleSheet,
  Font,
  Svg,
  Circle,
  Line,
  Path,
  Rect,
  renderToBuffer,
} from "@react-pdf/renderer";
import type { PublicResumeData, TemplateConfig, CustomSection, SectionId } from "@/types/resume";
import { formatGpa } from "@/types/resume";
import {
  getAtsVariant,
  getResumeContacts,
  getResumeLayout,
  getResumeSectionLabel,
  RESUME_LINK_COLOR,
  RESUME_SEPARATOR,
  type AtsVariant,
} from "@/lib/resume-layout";
import {
  formatDate,
  formatDateRange,
  formatDegree,
  getVisibleSections,
  hasContent,
  getSkillRows,
  resolveResumeBullets,
  findCustomSection,
  isCustomSectionId,
  tintOnWhite,
  resumeWithClonedSection,
  FONT_SCALE_MAP,
  LINE_SPACING_MAP,
} from "@/components/templates/template-helpers";
import { getTemplateFont } from "@/lib/template-fonts";
import { loadExportFonts } from "./template-fonts";
import { loadExportPhoto } from "./profile-photo";

// The on-screen templates never hyphenate; react-pdf does by default, which
// broke long contact lines as "Oppor-tunities". Keep words whole.
Font.registerHyphenationCallback((word) => [word]);

const HAIRLINE = "#d5d9df";
const META_COLOR = "#444444";

const registeredFonts = new Set<string>();

function pdfFont(value: string, bold = false) {
  const font = getTemplateFont(value);
  if (font.value === "arial") return bold ? "Helvetica-Bold" : "Helvetica";
  return bold ? `${font.docxFamily} Bold` : font.docxFamily;
}

function buildStyles(config: TemplateConfig, variant: AtsVariant) {
  const classic = variant === "classic";
  const layout = getResumeLayout(variant);
  const bodyFont = pdfFont(config.fontFamily);
  const headerFont = pdfFont(config.headerFontFamily || config.fontFamily, true);
  const scale = FONT_SCALE_MAP[config.fontSize] ?? 1;
  const size = (n: number) => Math.round(n * scale * 100) / 100;
  const lineHeight = Number(LINE_SPACING_MAP[config.lineSpacing] ?? 1.4);
  const ink = classic ? "#000000" : config.primaryColor || "#1b2230";
  const accent = config.accentColor || "#a3585c";
  const headerRules = {
    classic: {},
    accent: { borderBottomWidth: 2.5, borderBottomColor: accent },
    bold: {},
    timeline: { borderBottomWidth: 0.75, borderBottomColor: HAIRLINE },
    executive: {},
    editorial: { borderBottomWidth: 1.5, borderBottomColor: ink },
  };
  const sectionRules = {
    classic: { borderBottomWidth: 2, borderBottomColor: ink },
    accent: { borderLeftWidth: 2.5, borderLeftColor: accent, backgroundColor: tintOnWhite(accent, 0.1), paddingVertical: 2.5, paddingHorizontal: 5 },
    bold: {},
    timeline: { borderLeftWidth: 2, borderLeftColor: accent, paddingLeft: 5 },
    executive: { borderBottomWidth: 0.75, borderBottomColor: HAIRLINE, paddingBottom: 2 },
    editorial: { borderTopWidth: 0.75, borderTopColor: accent, paddingTop: 3 },
  };

  return StyleSheet.create({
    page: {
      paddingVertical: layout.verticalMargin,
      paddingHorizontal: layout.horizontalMargin,
      fontFamily: bodyFont,
      fontSize: size(layout.bodySize),
      lineHeight,
      color: "#000000",
    },
    body: { fontSize: size(layout.bodySize), lineHeight },
    header: { paddingBottom: classic ? 0 : 5, marginBottom: classic ? 4 : 0, ...headerRules[variant] },
    headerBoldRule: { marginTop: 5, marginBottom: 2, borderBottomWidth: 3.5, borderBottomColor: ink },
    execRuleTop: { borderBottomWidth: 1, borderBottomColor: ink },
    execRuleBottom: { marginTop: 1, borderBottomWidth: 1, borderBottomColor: ink },
    photo: {
      width: classic ? 42 : 39,
      height: classic ? 42 : 39,
      objectFit: "cover",
      alignSelf: classic ? "center" : "flex-start",
      marginBottom: 5,
    },
    name: {
      fontFamily: headerFont,
      color: ink,
      fontSize: size(layout.nameSize),
      lineHeight: 1.15,
      textAlign: classic ? "center" : "left",
    },
    contact: {
      fontSize: size(layout.secondarySize),
      color: classic ? "#000000" : META_COLOR,
      textAlign: classic ? "center" : "left",
      marginTop: 2,
    },
    contactLink: { color: RESUME_LINK_COLOR, textDecoration: "underline" },
    headline: {
      fontFamily: pdfFont(config.fontFamily, true),
      fontSize: size(layout.bodySize),
      marginTop: 1.5,
      textAlign: classic ? "center" : "left",
    },
    sectionHeading: { marginTop: layout.headingBefore, marginBottom: layout.headingAfter, ...sectionRules[variant] },
    sectionTitle: {
      fontFamily: headerFont,
      color: ink,
      fontSize: size(layout.headingSize),
      lineHeight: 1.2,
    },
    shortUnderline: { alignSelf: "flex-start", paddingBottom: 1, borderBottomWidth: 2, borderBottomColor: accent },
    datedLine: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
    lead: { flexGrow: 1, flexShrink: 1, flexBasis: 0 },
    date: {
      fontSize: size(layout.secondarySize),
      color: META_COLOR,
      marginLeft: 8,
      marginRight: layout.dateInset,
      maxWidth: "38%",
      textAlign: "right",
    },
    bold: { fontFamily: pdfFont(config.fontFamily, true) },
    italic: { fontFamily: bodyFont === "Helvetica" ? "Helvetica-Oblique" : bodyFont },
    sub: { fontSize: size(layout.secondarySize), color: META_COLOR },
    entry: { marginTop: layout.entryGap },
    skillRow: { marginTop: 2.5 },
    skillRowAligned: { flexDirection: "row", alignItems: "flex-start" },
    skillCategory: { width: layout.skillIndent, paddingRight: 6, fontFamily: pdfFont(config.fontFamily, true) },
    bulletRow: { marginTop: 1 },
    bulletMarker: { position: "absolute", left: layout.bulletIndent - 11, top: 0 },
    bulletText: { marginLeft: layout.bulletIndent },
    paraSm: { marginBottom: 3 },
    mt0: { marginTop: 1.5 },
    position: { marginTop: 3 },
  });
}

type Styles = ReturnType<typeof buildStyles>;

function Bullets({ bullets, description, config, styles }: {
  bullets?: string[];
  description?: string;
  config: TemplateConfig;
  styles: Styles;
}) {
  const { lines, paragraph } = resolveResumeBullets(bullets, description);
  if (paragraph) return <Text style={styles.mt0}>{paragraph}</Text>;
  if (lines.length === 0) return null;
  return (
    <View style={styles.mt0}>
      {lines.map((b, i) => (
        <PdfBullet key={i} bulletStyle={config.bulletStyle} styles={styles}>{b}</PdfBullet>
      ))}
    </View>
  );
}

function PdfBullet({ bulletStyle, styles, children }: {
  bulletStyle: TemplateConfig["bulletStyle"];
  styles: Styles;
  children: string;
}) {
  if (bulletStyle === "none") return <Text style={styles.bulletRow}>{children}</Text>;
  const lineHeight = styles.page.fontSize * styles.page.lineHeight;
  const center = lineHeight / 2;
  const size = styles.page.fontSize * 0.24;
  let marker: React.ReactNode;
  switch (bulletStyle) {
    case "dash":
      marker = <Line x1={0} y1={center} x2={size * 1.5} y2={center} stroke="#000000" strokeWidth={0.75} />;
      break;
    case "arrow":
      marker = <Path d={`M 0 ${center - size} L ${size * 1.5} ${center} L 0 ${center + size} Z`} fill="#000000" />;
      break;
    case "square":
      marker = <Rect x={0} y={center - size / 2} width={size} height={size} fill="#000000" />;
      break;
    default:
      marker = <Circle cx={size / 2} cy={center} r={size / 2} fill="#000000" />;
  }
  return (
    <View style={styles.bulletRow}>
      <Text style={styles.bulletText} orphans={1} widows={1}>{children}</Text>
      <Svg width={8} height={lineHeight} style={styles.bulletMarker} viewBox={`0 0 8 ${lineHeight}`}>
        {marker}
      </Svg>
    </View>
  );
}

function Section({ label, variant, styles, children }: {
  label: string;
  variant: AtsVariant;
  styles: Styles;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.body}>
      <View style={styles.sectionHeading} minPresenceAhead={styles.page.fontSize * styles.page.lineHeight * 2} wrap={false}>
        <Text style={variant === "bold" ? [styles.sectionTitle, styles.shortUnderline] : styles.sectionTitle}>
          {variant === "editorial" ? label : label.toUpperCase()}
        </Text>
      </View>
      {children}
    </View>
  );
}

function DatedLine({ title, date, variant, styles, bold = true, italicDate = false, keepNext = false }: {
  title: string;
  date: string;
  variant: AtsVariant;
  styles: Styles;
  bold?: boolean;
  italicDate?: boolean;
  keepNext?: boolean;
}) {
  const presence = keepNext ? styles.page.fontSize * styles.page.lineHeight : 0;
  if (variant === "classic" && date) {
    return (
      <View style={styles.datedLine} minPresenceAhead={presence} wrap={false}>
        <Text style={bold ? [styles.lead, styles.bold] : styles.lead}>{title}</Text>
        <Text style={italicDate ? [styles.date, styles.italic] : styles.date}>{date}</Text>
      </View>
    );
  }
  return (
    <Text minPresenceAhead={presence}>
      {bold ? <Text style={styles.bold}>{title}</Text> : title}
      {date && <Text style={styles.sub}>{title && RESUME_SEPARATOR}{date}</Text>}
    </Text>
  );
}

function renderWorkItems(
  items: PublicResumeData["workExperience"],
  config: TemplateConfig,
  styles: Styles,
  variant: AtsVariant
) {
  const roleFirst = variant === "timeline" || variant === "editorial";
  return items.map((experience, index) => (
    <View key={experience.id || index} style={index > 0 ? styles.entry : undefined}>
      {experience.company && (!roleFirst || !experience.positions.length) ? (
        <Text style={styles.bold} minPresenceAhead={experience.positions.length ? styles.page.fontSize * styles.page.lineHeight * 2 : 0}>
          {experience.company}
        </Text>
      ) : null}
      {experience.positions.map((position, i) => {
        const date = formatDateRange(position.startDate, position.endDate, position.isCurrent);
        const meta = [experience.company, date].filter(Boolean).join(RESUME_SEPARATOR);
        const hasDescription = !!(position.bullets?.some(Boolean) || position.description?.trim());
        return (
          <View key={position.id || i} style={i > 0 ? styles.position : undefined}>
            {roleFirst ? (
              <>
                {position.title ? (
                  <Text style={styles.bold} minPresenceAhead={meta ? styles.page.fontSize * styles.page.lineHeight : 0}>{position.title}</Text>
                ) : null}
                {meta ? <Text style={styles.sub}>{meta}</Text> : null}
              </>
            ) : (
              <DatedLine title={position.title} date={date} variant={variant} styles={styles} bold={variant !== "classic"} italicDate keepNext={hasDescription} />
            )}
            <Bullets bullets={position.bullets} description={position.description} config={config} styles={styles} />
          </View>
        );
      })}
    </View>
  ));
}

function renderEducationItems(items: PublicResumeData["education"], styles: Styles, variant: AtsVariant) {
  const classic = variant === "classic";
  const roleFirst = variant === "timeline" || variant === "editorial";
  return items.map((education, index) => {
    const date = formatDateRange(education.startDate, education.endDate);
    const degree = formatDegree(education, classic);
    const gpa = formatGpa(education);
    const detail = classic
      ? [degree, gpa && `GPA: ${gpa}`].filter(Boolean).join(" · ")
      : [roleFirst ? education.institution : degree, date, gpa && `GPA: ${gpa}`].filter(Boolean).join(RESUME_SEPARATOR);
    return (
      <View key={education.id || index} style={index > 0 ? styles.entry : undefined}>
        <DatedLine title={roleFirst ? degree : education.institution} date={classic ? date : ""} variant={variant} styles={styles} keepNext={!!detail} />
        {detail ? <Text style={classic ? styles.italic : styles.sub}>{detail}</Text> : null}
      </View>
    );
  });
}

function renderSkillItems(items: PublicResumeData["skills"], styles: Styles, variant: AtsVariant) {
  return getSkillRows(items).map(({ category, text }, index) => {
    const spacing = index > 0 ? styles.skillRow : undefined;
    if (variant === "classic" && category) {
      return (
        <View key={category} style={spacing ? [styles.skillRowAligned, spacing] : styles.skillRowAligned}>
          <Text style={styles.skillCategory}>{category}</Text>
          <Text style={styles.lead}>{text}</Text>
        </View>
      );
    }
    return (
      <Text key={category} style={spacing}>
        {category ? <Text style={styles.bold}>{category}: </Text> : null}
        {text}
      </Text>
    );
  });
}

function renderProjectItems(
  items: PublicResumeData["projects"],
  config: TemplateConfig,
  styles: Styles,
  variant: AtsVariant
) {
  return items.map((project, index) => {
    const date = formatDateRange(project.startDate, project.endDate, project.isCurrent);
    const separateDate = variant === "timeline";
    return (
      <View key={project.id || index} style={index > 0 ? styles.entry : undefined}>
        <DatedLine
          title={project.name}
          date={separateDate ? "" : date}
          variant={variant}
          styles={styles}
          keepNext={!!(project.description?.trim() || project.technologies?.length || (separateDate && date))}
        />
        {separateDate && date ? <Text style={styles.sub}>{date}</Text> : null}
        <Bullets description={project.description} config={config} styles={styles} />
        {project.technologies?.length ? <Text style={styles.sub}>Tech: {project.technologies.join(", ")}</Text> : null}
      </View>
    );
  });
}

function Header({ info, variant, styles }: {
  info: PublicResumeData["personalInfo"];
  variant: AtsVariant;
  styles: Styles;
}) {
  if (!info) return null;
  const classic = variant === "classic";
  const contacts = getResumeContacts(info);
  const contactLine = contacts.length > 0 ? (
    <Text style={styles.contact}>
      {contacts.map(({ text, href }, index) => (
        <Fragment key={index}>
          {index > 0 && RESUME_SEPARATOR}
          {href ? <Link src={href} style={styles.contactLink}>{text}</Link> : text}
        </Fragment>
      ))}
    </Text>
  ) : null;
  const headline = info.title ? <Text style={styles.headline}>{info.title}</Text> : null;

  return (
    <View style={styles.header} wrap={false}>
      {info.photoUrl ? <PdfImage style={styles.photo} src={info.photoUrl} /> : null}
      {info.name ? <Text style={styles.name}>{info.name}</Text> : null}
      {classic ? contactLine : headline}
      {variant === "bold" ? <View style={styles.headerBoldRule} /> : null}
      {classic ? headline : contactLine}
      {variant === "executive" ? <><View style={styles.execRuleTop} /><View style={styles.execRuleBottom} /></> : null}
    </View>
  );
}

function ResumePdfDocument({
  resume,
  config,
  variant,
}: {
  resume: PublicResumeData;
  config: TemplateConfig;
  variant: AtsVariant;
}) {
  const styles = buildStyles(config, variant);
  const info = resume.personalInfo;
  const visible = getVisibleSections(resume);

  // react-pdf does not cascade fontSize, so each section that carries an
  // override gets its own StyleSheet. Cached by resolved size+spacing, so a
  // document builds at most a handful. Mirrors <SectionFrame> in the preview.
  const styleCache = new Map<string, Styles>();
  function stylesFor(sectionId: string): Styles {
    const o = config.sectionStyles?.[sectionId as SectionId];
    if (!o || (!o.fontSize && !o.lineSpacing)) return styles;
    const fontSize = o.fontSize ?? config.fontSize;
    const lineSpacing = o.lineSpacing ?? config.lineSpacing;
    const key = `${fontSize}|${lineSpacing}`;
    let cached = styleCache.get(key);
    if (!cached) {
      cached = buildStyles({ ...config, fontSize, lineSpacing }, variant);
      styleCache.set(key, cached);
    }
    return cached;
  }

  function sectionFrame(sectionId: string) {
    const o = config.sectionStyles?.[sectionId as SectionId];
    if (!o || (!o.fontSize && !o.lineSpacing)) return undefined;
    const st = stylesFor(sectionId);
    return { fontSize: st.page.fontSize, lineHeight: st.page.lineHeight };
  }

  // Section supplies the heading for each body.
  const renderersFor = (styles: Styles, resumeData = resume): Record<string, () => React.ReactNode> => {
    const resume = resumeData;
    return {
    personalInfo: () =>
      info ? <Header key="pi" info={info} variant={variant} styles={styles} /> : null,

    summary: () =>
      resume.summary ? (
        <Text key="sum" style={styles.body}>
          {resume.summary}
        </Text>
      ) : null,

    workExperience: () =>
      hasContent(resume, "workExperience") ? (
        renderWorkItems(resume.workExperience, config, styles, variant)
      ) : null,

    education: () =>
      hasContent(resume, "education") ? (
        renderEducationItems(resume.education, styles, variant)
      ) : null,

    skills: () =>
      hasContent(resume, "skills") ? (
        <View key="sk">{renderSkillItems(resume.skills, styles, variant)}</View>
      ) : null,

    certifications: () =>
      hasContent(resume, "certifications") ? (
        <View key="cert">
          {resume.certifications.map((c, i) => (
            <View key={c.id || i} style={i === resume.certifications.length - 1 ? undefined : styles.paraSm}>
              <Text>
                <Text style={styles.bold}>{c.name}</Text>
                {c.issuer ? ` — ${c.issuer}` : ""}
                {c.date ? ` (${formatDate(c.date)})` : ""}
              </Text>
              {c.credentialId ? (
                <Text style={styles.sub}>Credential ID: {c.credentialId}</Text>
              ) : null}
            </View>
          ))}
        </View>
      ) : null,

    languages: () =>
      hasContent(resume, "languages") ? (
        <View key="lang">
          <Text>
            {resume.languages
              .map((l) => `${l.language}${l.proficiency ? ` (${l.proficiency})` : ""}`)
              .join(", ")}
          </Text>
        </View>
      ) : null,

    projects: () =>
      hasContent(resume, "projects") ? (
        renderProjectItems(resume.projects, config, styles, variant)
      ) : null,

    awards: () =>
      hasContent(resume, "awards") ? (
        <View key="aw">
          {resume.awards.map((a, i) => (
            <Text key={a.id || i} style={i === resume.awards.length - 1 ? undefined : styles.paraSm}>
              <Text style={styles.bold}>{a.title}</Text>
              {a.issuer ? ` — ${a.issuer}` : ""}
              {a.date ? ` (${formatDate(a.date)})` : ""}
            </Text>
          ))}
        </View>
      ) : null,

    references: () =>
      hasContent(resume, "references") ? (
        <View key="ref">
          {resume.references.map((r, i) => (
            <Text key={r.id || i} style={i === resume.references.length - 1 ? undefined : styles.paraSm}>
              <Text style={styles.bold}>{r.name}</Text>
              {r.position ? `, ${r.position}` : ""}
              {r.company ? ` at ${r.company}` : ""}
              {r.email ? ` — ${r.email}` : ""}
              {r.phone ? ` | ${r.phone}` : ""}
            </Text>
          ))}
        </View>
      ) : null,

    customSections: () =>
      hasContent(resume, "customSections") ? (
        <View key="cs">
          {resume.customSections
            .filter((s) => !s.basedOn && s.content)
            .map((s) => (
              <Section key={s.id} label={s.title} variant={variant} styles={styles}>
                <Text>{s.content}</Text>
              </Section>
            ))}
        </View>
      ) : null,
    };
  };

  function renderCloned(cs: CustomSection) {
    const cloneStyles = stylesFor(cs.basedOn || "customSections");
    let body: React.ReactNode;
    if (!cs.basedOn || !cs.items?.length) {
      if (!cs.content) return null;
      body = <Text>{cs.content}</Text>;
    } else {
      body = renderersFor(cloneStyles, resumeWithClonedSection(resume, cs))[cs.basedOn]?.();
    }
    const node = (
      <Section
        key={cs.id}
        label={cs.title}
        variant={variant}
        styles={cloneStyles}
      >
        {body}
      </Section>
    );
    return node;
  }

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {visible.map((s) => {
          if (isCustomSectionId(s)) {
            const cs = findCustomSection(resume, s);
            return cs ? renderCloned(cs) : null;
          }
          const sectionStyles = stylesFor(s);
          const body = renderersFor(sectionStyles)[s]?.();
          if (!body) return null;

          // personalInfo is the header and customSections labels its own
          // entries; everything else gets a heading from <Section>.
          const label = s === "personalInfo" || s === "customSections"
            ? null
            : config.sectionTitles?.[s as SectionId] || getResumeSectionLabel(s, variant);

          const node =
            label === null ? (
              body
            ) : (
              <Section
                key={s}
                label={label}
                variant={variant}
                styles={sectionStyles}
              >
                {body}
              </Section>
            );

          return label === null ? <View key={s} style={sectionFrame(s)}>{node}</View> : node;
        })}
      </Page>
    </Document>
  );
}

export async function generatePdf(
  resume: PublicResumeData,
  config: TemplateConfig,
  templateId?: string
): Promise<Buffer> {
  const variant = getAtsVariant(templateId ?? resume.templateId);
  const [exportFonts, photo] = await Promise.all([
    loadExportFonts(config),
    loadExportPhoto(resume.personalInfo?.photoUrl),
  ]);
  for (const font of exportFonts) {
    if (!registeredFonts.has(font.name)) {
      Font.register({ family: font.name, src: `data:font/ttf;base64,${font.data.toString("base64")}` });
      registeredFonts.add(font.name);
    }
  }
  const pdfResume = resume.personalInfo ? {
    ...resume,
    personalInfo: { ...resume.personalInfo, photoUrl: photo ? `data:image/png;base64,${photo.toString("base64")}` : "" },
  } : resume;
  return renderToBuffer(
    <ResumePdfDocument resume={pdfResume} config={config} variant={variant} />
  );
}

export function pdfFilename(resume: PublicResumeData): string {
  const safe = (resume.personalInfo?.name || resume.title || "Resume")
    .replace(/[^a-zA-Z0-9_\- ]/g, "")
    .trim()
    .replace(/\s+/g, "_");
  return `CV_${safe || "Resume"}.pdf`;
}
