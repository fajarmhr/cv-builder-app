"use client";

import { createElement, Suspense, useEffect, useRef, useState } from "react";
import { useResumeStore } from "@/lib/store/resume-store";
import { getTemplateComponent } from "@/components/templates/TemplateRegistry";
import { getDefaultTemplateConfig } from "@/lib/resume-layout";
import { Button } from "@/components/ui/button";
import { ZoomIn, ZoomOut, Maximize2 } from "lucide-react";
import styles from "@/components/editor/editor-workspace.module.css";

const ZOOM_LEVELS = [20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150];
// A4 at 96 dpi.
const A4_WIDTH = 794;

export function CVPreview() {
  const { resume } = useResumeStore();
  const [zoomOverride, setZoomOverride] = useState<number | null>(null);
  const [fitZoom, setFitZoom] = useState(50);
  const canvas = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;

    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentBoxSize?.[0]?.inlineSize ?? entry.contentRect.width;
      if (width > 0) setFitZoom(Math.min(100, Math.floor((width / A4_WIDTH) * 100)));
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const zoom = zoomOverride ?? fitZoom;
  const lowerZoom = ZOOM_LEVELS.findLast((level) => level < zoom);
  const higherZoom = ZOOM_LEVELS.find((level) => level > zoom);

  return (
    <section className={styles.preview} aria-label="Résumé preview">
      <div className={styles.previewHeader}>
        <div className={styles.previewLabel}>
          <h2>Preview</h2>
          <span>A4</span>
        </div>
        <div className={styles.zoomControls} role="group" aria-label="Preview zoom">
          <Button variant="ghost" size="icon" className={styles.iconButton} aria-label="Zoom out" title="Zoom out" disabled={lowerZoom === undefined} onClick={() => setZoomOverride(lowerZoom ?? null)}>
            <ZoomOut aria-hidden="true" />
          </Button>
          <output className={styles.zoomValue}>{zoom}%</output>
          <Button variant="ghost" size="icon" className={styles.iconButton} aria-label="Zoom in" title="Zoom in" disabled={higherZoom === undefined} onClick={() => setZoomOverride(higherZoom ?? null)}>
            <ZoomIn aria-hidden="true" />
          </Button>
          <Button variant="ghost" className={styles.fitButton} aria-pressed={zoomOverride === null} onClick={() => setZoomOverride(null)} aria-label="Fit to width" title="Fit to width">
            <Maximize2 aria-hidden="true" /> <span>Fit</span>
          </Button>
        </div>
      </div>
      <div className={styles.canvas} ref={canvas} role="region" tabIndex={0} aria-label="Scrollable A4 preview">
        <div className={styles.paperRail}>
          <div className={styles.paper} style={{ width: A4_WIDTH, zoom: zoom / 100 }}>
            <Suspense fallback={<div className={`animate-pulse ${styles.paperLoading}`} role="status"><span className="sr-only">Loading preview</span></div>}>
              {resume && createElement(getTemplateComponent(resume.templateId), {
                resume,
                config: resume.templateConfig || getDefaultTemplateConfig(resume.templateId),
              })}
            </Suspense>
          </div>
        </div>
      </div>
    </section>
  );
}
