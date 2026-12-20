import type { TemplateConfig } from "@/types/resume";
import { AlignmentType } from "docx";
import { getAtsVariant, getResumeLayout } from "@/lib/resume-layout";
import { getTemplateFont } from "@/lib/template-fonts";
import { tintOnWhite, FONT_SCALE_MAP, LINE_SPACING_MAP } from "@/components/templates/template-helpers";

function wordColor(color: string) {
  const hex = color.replace("#", "");
  return hex.length === 3 ? [...hex].map((c) => c.repeat(2)).join("") : hex;
}

function wordFonts(fontId: string) {
  const font = getTemplateFont(fontId);
  // Embedded font family names also become part names in the Word package.
  return {
    regular: font.docxFamily.replace(/\s/g, ""),
    bold: font.value === "arial" ? "Arial" : font.docxFamily.replace(/\s/g, "") + "Bold",
  };
}

export function getDocxStyles(config: TemplateConfig, templateId?: string) {
  const variant = getAtsVariant(templateId);
  const classic = variant === "classic";
  const layout = getResumeLayout(variant);
  const scale = FONT_SCALE_MAP[config.fontSize] ?? 1;
  const size = (points: number) => Math.round(points * scale * 2);
  const normalSize = size(layout.bodySize);
  const body = wordFonts(config.fontFamily);
  const header = wordFonts(config.headerFontFamily || config.fontFamily);
  const accentColor = wordColor(config.accentColor || "#a3585c");
  const headingTextColor = classic ? "000000" : wordColor(config.primaryColor || "#1b2230");
  const headerRuleSize = { classic: 0, accent: 20, bold: 28, timeline: 6, executive: 6, editorial: 12 };

  return {
    variant,
    layout,
    titleSize: size(layout.nameSize),
    heading2Size: size(layout.headingSize),
    normalSize,
    subSize: size(layout.secondarySize),
    fontFamily: body.regular,
    boldFontFamily: body.bold,
    headerBoldFontFamily: header.bold,
    accentColor,
    headingTextColor,
    headerAlign: classic ? AlignmentType.CENTER : AlignmentType.LEFT,
    headingShading: variant === "accent" ? wordColor(tintOnWhite("#" + accentColor, 0.1)) : null,
    headerRuleSize: headerRuleSize[variant],
    headerRuleColor: variant === "accent" ? accentColor : variant === "timeline" ? "d5d9df" : headingTextColor,
    bulletStyle: config.bulletStyle || "disc",
    spacing: {
      line: Math.round(normalSize * 10 * Number(LINE_SPACING_MAP[config.lineSpacing] ?? 1.4)),
    },
    margins: {
      top: layout.verticalMargin * 20,
      bottom: layout.verticalMargin * 20,
      left: layout.horizontalMargin * 20,
      right: layout.horizontalMargin * 20,
    },
  };
}

export type DocxStyleConfig = ReturnType<typeof getDocxStyles>;
