"use client";

import type { CSSProperties, ReactNode } from "react";
import type { TemplateConfig } from "@/types/resume";
import { getResumeLayout, RESUME_LINK_COLOR, type AtsVariant } from "@/lib/resume-layout";
import { getTemplateFont } from "@/lib/template-fonts";
import { FONT_SCALE_MAP, LINE_SPACING_MAP } from "./template-helpers";

interface TemplateWrapperProps {
  config: TemplateConfig;
  children: ReactNode;
  variant: AtsVariant;
}

export function TemplateWrapper({ config, children, variant }: TemplateWrapperProps) {
  const layout = getResumeLayout(variant);
  const fontFamily = getTemplateFont(config.fontFamily).cssFamily;
  const headerFontFamily = getTemplateFont(
    config.headerFontFamily || config.fontFamily
  ).cssFamily;
  const lineSpacing = LINE_SPACING_MAP[config.lineSpacing] || LINE_SPACING_MAP["normal"];
  const scale = FONT_SCALE_MAP[config.fontSize] ?? 1;

  return (
    <div
      className="cv-template-root bg-white text-black min-h-full"
      style={
        {
          fontFamily,
          lineHeight: lineSpacing,
          padding: `${layout.verticalMargin}pt ${layout.horizontalMargin}pt`,
          overflowWrap: "anywhere",
          "--primary-color": variant === "classic" ? "#000000" : config.primaryColor || "#1b2230",
          "--accent-color": config.accentColor || "#a3585c",
          "--header-font-family": headerFontFamily,
          "--resume-link-color": RESUME_LINK_COLOR,
          "--resume-body-size": `${layout.bodySize}pt`,
          "--resume-name-size": `${layout.nameSize}pt`,
          "--resume-heading-size": `${layout.headingSize}pt`,
          "--resume-secondary-size": `${layout.secondarySize}pt`,
          "--resume-heading-before": `${layout.headingBefore}pt`,
          "--resume-heading-after": `${layout.headingAfter}pt`,
          "--resume-entry-gap": `${layout.entryGap}pt`,
          "--resume-date-inset": `${layout.dateInset}pt`,
          "--resume-skill-indent": `${layout.skillIndent}pt`,
          "--resume-bullet-indent": `${layout.bulletIndent}pt`,
          "--line-spacing": lineSpacing,
          "--cv-scale": scale,
        } as CSSProperties
      }
    >
      {children}
    </div>
  );
}
