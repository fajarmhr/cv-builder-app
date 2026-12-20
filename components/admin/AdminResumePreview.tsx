"use client";

import { createElement, Suspense, useEffect, useRef, useState } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import { getTemplateComponent } from "@/components/templates/TemplateRegistry";
import { getDefaultTemplateConfig } from "@/lib/resume-layout";
import type { ResumeData } from "@/types/resume";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminBackLink } from "./AdminControls";
import styles from "./admin.module.css";

const A4_W = 794;
const A4_H = 1123;
const MIN_ZOOM = 0.25;

// Read-only admin view of any user's résumé — renders the live template so it
// matches what the owner sees. No editing, no downloads.
export function AdminResumePreview({
  resume,
  ownerName,
  ownerUsername,
  ownerId,
}: {
  resume: ResumeData;
  ownerName: string;
  ownerUsername: string;
  ownerId: string;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const [manualZoom, setManualZoom] = useState<number | null>(null);
  const [fitZoom, setFitZoom] = useState(0.8);
  const [paperHeight, setPaperHeight] = useState(A4_H);
  const zoom = manualZoom ?? fitZoom;

  const config = resume.templateConfig || getDefaultTemplateConfig(resume.templateId);

  useEffect(() => {
    const stage = stageRef.current;
    const paper = paperRef.current;
    if (!stage || !paper) return;

    const observer = new ResizeObserver((entries) => {
      for (const { target, contentRect } of entries) {
        if (target === stage && contentRect.width > 0) setFitZoom(Math.min(1, contentRect.width / A4_W));
        if (target === paper) setPaperHeight(contentRect.height);
      }
    });
    observer.observe(stage);
    observer.observe(paper);
    return () => observer.disconnect();
  }, []);

  function step(dir: 1 | -1) {
    setManualZoom(Math.max(MIN_ZOOM, Math.min(1, Math.round((zoom + dir * 0.1) * 100) / 100)));
  }

  return (
    <div className={`dashboard-shell ${styles.shell}`}>
      <div className={styles.container}>
        <AdminBackLink href={`/admin/users/${ownerId}`}>Back to account</AdminBackLink>
        <header className={styles.hero}>
          <div>
            <p className="eyebrow mb-2 text-[var(--c-accent)]">Read-only résumé</p>
            <h1 className={styles.title}>{resume.title}</h1>
            <p className="mt-3 text-sm text-[var(--c-muted)] [overflow-wrap:anywhere]">{ownerName} · @{ownerUsername}</p>
          </div>
        </header>

        <section className={styles.panel} aria-labelledby="admin-preview-heading">
          <div className={styles.panelHeader}>
            <h2 id="admin-preview-heading" className="text-[1.65rem] leading-none">Preview</h2>
            <div role="group" aria-label="Preview zoom" className="flex flex-wrap items-center gap-1">
              <button type="button" onClick={() => setManualZoom(null)} aria-pressed={manualZoom === null} className={`${styles.action} aria-pressed:bg-[var(--c-surface-2)]`}>
                Fit width
              </button>
              <button type="button" onClick={() => step(-1)} disabled={zoom <= MIN_ZOOM} aria-label="Zoom out" className={styles.action}>
                <ZoomOut size={17} aria-hidden="true" />
              </button>
              <output className="w-11 text-center text-sm tabular-nums text-[var(--c-muted)]">
                {Math.round(zoom * 100)}%
              </output>
              <button type="button" onClick={() => step(1)} disabled={zoom >= 1} aria-label="Zoom in" className={styles.action}>
                <ZoomIn size={17} aria-hidden="true" />
              </button>
            </div>
          </div>
          <div ref={stageRef} role="region" aria-label="Résumé document" tabIndex={0} className={`${styles.paperStage} ${styles.focus}`}>
            <div className={styles.paperFrame} style={{ width: A4_W * zoom, height: paperHeight * zoom }}>
              <div ref={paperRef} className={styles.paper} style={{ width: A4_W, minHeight: A4_H, transform: `scale(${zoom})` }}>
                <Suspense fallback={
                  <div role="status" className="space-y-6 p-20">
                    <span className="sr-only">Loading résumé preview</span>
                    <Skeleton className="mx-auto h-8 w-1/2 bg-slate-100 motion-reduce:animate-none" />
                    <Skeleton className="h-4 w-4/5 bg-slate-100 motion-reduce:animate-none" />
                    <Skeleton className="h-4 w-2/3 bg-slate-100 motion-reduce:animate-none" />
                  </div>
                }>
                  {createElement(getTemplateComponent(resume.templateId), { resume, config })}
                </Suspense>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
