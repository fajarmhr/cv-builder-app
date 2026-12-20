"use client";

import { Fragment, type CSSProperties, type ReactNode } from "react";
import { formatGpa, type SectionId } from "@/types/resume";
import {
  getResumeContacts,
  getResumeSectionLabel,
  RESUME_SEPARATOR,
  type AtsVariant,
} from "@/lib/resume-layout";
import { TemplateWrapper } from "../TemplateWrapper";
import type { TemplateProps } from "../TemplateRegistry";
import {
  BulletList,
  findCustomSection,
  formatDate,
  formatDateRange,
  formatDegree,
  getSkillRows,
  getVisibleSections,
  hasContent,
  isCustomSectionId,
  ProfilePhoto,
  resumeWithClonedSection,
  SectionFrame,
  tintOnWhite,
} from "../template-helpers";
import styles from "./ats-template.module.css";

function Header({ info, variant }: { info: TemplateProps["resume"]["personalInfo"]; variant: AtsVariant }) {
  if (!info) return null;
  const contacts = getResumeContacts(info);
  const contactLine = contacts.length > 0 && (
    <p className={styles.contact}>
      {contacts.map(({ text, href }, index) => (
        <Fragment key={index}>
          {index > 0 && RESUME_SEPARATOR}
          {href ? <a href={href} target="_blank" rel="noreferrer">{text}</a> : text}
        </Fragment>
      ))}
    </p>
  );
  const headline = info.title && <p className={styles.headline}>{info.title}</p>;

  return (
    <header className={`${styles.header} ${styles[variant]}`}>
      <ProfilePhoto photoUrl={info.photoUrl} name={info.name} size={variant === "classic" ? 56 : 52} className={styles.photo} />
      {info.name && <h1 className={styles.name}>{info.name}</h1>}
      {variant === "classic" ? contactLine : headline}
      {variant === "bold" && <div className={styles.headerRule} />}
      {variant === "classic" ? headline : contactLine}
    </header>
  );
}

function Section({ children, label, variant }: { children: ReactNode; label: string; variant: AtsVariant }) {
  return (
    <section className={`${styles.section} ${styles[variant]}`}>
      <h2 className={styles.sectionTitle}>
        <span>{label}</span>
      </h2>
      {children}
    </section>
  );
}

function DatedLine({ title, date, variant, bold = true, italicDate = false }: {
  title: string;
  date: string;
  variant: AtsVariant;
  bold?: boolean;
  italicDate?: boolean;
}) {
  const titleText = bold ? <strong>{title}</strong> : <span>{title}</span>;
  if (variant === "classic") {
    return (
      <p className={styles.datedLine}>
        {titleText}
        {date && <span className={styles.date} style={italicDate ? { fontStyle: "italic" } : undefined}>{date}</span>}
      </p>
    );
  }
  return (
    <p>
      {titleText}
      {date && <span className={styles.meta}>{title && RESUME_SEPARATOR}{date}</span>}
    </p>
  );
}

function VariantTemplate({ resume, config, variant }: TemplateProps & { variant: AtsVariant }) {
  const classic = variant === "classic";
  const roleFirst = variant === "timeline" || variant === "editorial";
  const band = tintOnWhite(config.accentColor || "#a3585c", 0.1);

  function renderBody(id: string, data = resume): ReactNode {
    if (!hasContent(data, id)) return null;

    switch (id) {
      case "personalInfo":
        return <Header info={data.personalInfo} variant={variant} />;
      case "summary":
        return <p className={styles.copy}>{data.summary}</p>;
      case "workExperience":
        return data.workExperience.map((experience, index) => (
          <div className={styles.entry} key={experience.id || index}>
            {experience.company && (!roleFirst || !experience.positions.length) && <p><strong>{experience.company}</strong></p>}
            {experience.positions.map((position, positionIndex) => {
              const date = formatDateRange(position.startDate, position.endDate, position.isCurrent);
              const meta = [experience.company, date].filter(Boolean).join(RESUME_SEPARATOR);
              return (
                <div key={position.id || positionIndex} className={styles.position}>
                  {roleFirst ? (
                    <>
                      {position.title && <p><strong>{position.title}</strong></p>}
                      {meta && <p className={styles.meta}>{meta}</p>}
                    </>
                  ) : (
                    <DatedLine title={position.title} date={date} variant={variant} bold={!classic} italicDate={classic} />
                  )}
                  <BulletList bullets={position.bullets} description={position.description} bulletStyle={config.bulletStyle} />
                </div>
              );
            })}
          </div>
        ));
      case "education":
        return data.education.map((education, index) => {
          const date = formatDateRange(education.startDate, education.endDate);
          const degree = formatDegree(education, classic);
          const gpa = formatGpa(education);
          const detail = [degree, gpa && `GPA: ${gpa}`].filter(Boolean).join(" · ");
          const title = roleFirst ? degree : education.institution;
          const secondary = [roleFirst ? education.institution : degree, date, gpa && `GPA: ${gpa}`]
            .filter(Boolean).join(RESUME_SEPARATOR);
          return (
            <div className={styles.entry} key={education.id || index}>
              <DatedLine title={title} date={classic ? date : ""} variant={variant} />
              {classic ? detail && <p><em>{detail}</em></p> : secondary && <p className={styles.meta}>{secondary}</p>}
            </div>
          );
        });
      case "skills":
        return getSkillRows(data.skills).map(({ category, text }) => (
          <p key={category} className={classic && category ? styles.skillRowAligned : styles.skillRow}>
            {category && <strong>{category}{classic ? "" : ": "}</strong>}
            <span>{text}</span>
          </p>
        ));
      case "certifications":
        return data.certifications.map((certification, index) => (
          <div className={styles.shortEntry} key={certification.id || index}>
            <p>
              <strong>{certification.name}</strong>
              {certification.issuer && ` — ${certification.issuer}`}
              {certification.date && ` (${formatDate(certification.date)})`}
            </p>
            {certification.credentialId && <p className={styles.meta}>Credential ID: {certification.credentialId}</p>}
          </div>
        ));
      case "languages":
        return <p>{data.languages.map((l) => l.proficiency ? `${l.language} (${l.proficiency})` : l.language).join(", ")}</p>;
      case "projects":
        return data.projects.map((project, index) => {
          const date = formatDateRange(project.startDate, project.endDate, project.isCurrent);
          return (
            <div key={project.id || index} className={styles.entry}>
              <DatedLine title={project.name} date={variant === "timeline" ? "" : date} variant={variant} />
              {variant === "timeline" && date && <p className={styles.meta}>{date}</p>}
              <BulletList description={project.description} bulletStyle={config.bulletStyle} />
              {project.technologies?.length > 0 && <p className={styles.meta}>Tech: {project.technologies.join(", ")}</p>}
            </div>
          );
        });
      case "awards":
        return data.awards.map((award, index) => (
          <p className={styles.shortEntry} key={award.id || index}>
            <strong>{award.title}</strong>
            {award.issuer && ` — ${award.issuer}`}
            {award.date && ` (${formatDate(award.date)})`}
          </p>
        ));
      case "references":
        return data.references.map((reference, index) => (
          <p className={styles.shortEntry} key={reference.id || index}>
            <strong>{reference.name}</strong>
            {reference.position && `, ${reference.position}`}{reference.company && ` at ${reference.company}`}
            {reference.email && ` — ${reference.email}`}{reference.phone && ` | ${reference.phone}`}
          </p>
        ));
      case "customSections":
        return data.customSections.filter((section) => !section.basedOn && section.content).map((section) => (
          <Section key={section.id} label={section.title} variant={variant}>
            <p className={styles.copy}>{section.content}</p>
          </Section>
        ));
      default:
        return null;
    }
  }

  return (
    <TemplateWrapper config={config} variant={variant}>
      <article aria-label="Résumé" style={{ "--resume-heading-band": band } as CSSProperties}>
        {getVisibleSections(resume).map((id) => {
          if (isCustomSectionId(id)) {
            const custom = findCustomSection(resume, id);
            if (!custom) return null;
            const body = custom.basedOn && custom.items?.length
              ? renderBody(custom.basedOn, resumeWithClonedSection(resume, custom))
              : custom.content && <p className={styles.copy}>{custom.content}</p>;
            return body && (
              <SectionFrame key={id} sectionId={custom.basedOn || "customSections"} config={config}>
                <Section label={custom.title} variant={variant}>{body}</Section>
              </SectionFrame>
            );
          }
          const body = renderBody(id);
          if (!body) return null;
          const label = id === "personalInfo" || id === "customSections"
            ? null
            : config.sectionTitles?.[id as SectionId] || getResumeSectionLabel(id, variant);
          return (
            <SectionFrame key={id} sectionId={id} config={config}>
              {label ? <Section label={label} variant={variant}>{body}</Section> : body}
            </SectionFrame>
          );
        })}
      </article>
    </TemplateWrapper>
  );
}

export const ClassicTemplate = (props: TemplateProps) => <VariantTemplate {...props} variant="classic" />;
export const AccentTemplate = (props: TemplateProps) => <VariantTemplate {...props} variant="accent" />;
export const BoldTemplate = (props: TemplateProps) => <VariantTemplate {...props} variant="bold" />;
export const TimelineTemplate = (props: TemplateProps) => <VariantTemplate {...props} variant="timeline" />;
export const ExecutiveTemplate = (props: TemplateProps) => <VariantTemplate {...props} variant="executive" />;
export const EditorialTemplate = (props: TemplateProps) => <VariantTemplate {...props} variant="editorial" />;
