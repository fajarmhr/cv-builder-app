"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import styles from "./document-preview.module.css";

const PAPER_WIDTH = 794;

export function DocumentPreview({ title, subtitle, navigation, actions, children }: {
  title: string;
  subtitle: string;
  navigation?: React.ReactNode;
  actions: React.ReactNode;
  children: React.ReactNode;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(38);
  const [override, setOverride] = useState<number | null>(null);
  const zoom = override ?? fit;

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      if (width > 0) setFit(Math.min(100, Math.floor(width / PAPER_WIDTH * 100)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={`dashboard-shell ${styles.screen}`}>
      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <Link className="app-wordmark" href="/dashboard">{process.env.NEXT_PUBLIC_APP_NAME || "CV Builder"}</Link>
          <ThemeToggle />
        </div>
      </header>
      <main id="app-main" tabIndex={-1} className={styles.main}>
        <div className={styles.header}>
          <div className={styles.heading}>
            {navigation}
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          <div className={styles.actions}>{actions}</div>
        </div>
        <section className={styles.stage} aria-label="Résumé preview">
          <div className={styles.controls}>
            <span className={styles.paperSize}>A4 preview</span>
            <div className={styles.zoom} role="group" aria-label="Preview zoom">
              <Button variant="ghost" size="icon-sm" type="button" aria-label="Zoom out" disabled={zoom <= 25} onClick={() => setOverride(Math.max(25, zoom - 10))}><Minus aria-hidden="true" /></Button>
              <output aria-label="Zoom level">{zoom}%</output>
              <Button variant="ghost" size="icon-sm" type="button" aria-label="Zoom in" disabled={zoom >= 150} onClick={() => setOverride(Math.min(150, zoom + 10))}><Plus aria-hidden="true" /></Button>
              <Button variant="ghost" size="sm" type="button" aria-label="Fit to width" aria-pressed={override === null} onClick={() => setOverride(null)}>Fit width</Button>
            </div>
          </div>
          <div className={styles.viewport} ref={viewport} tabIndex={0} aria-label="Scrollable résumé document">
            <div className={styles.rail}>
              <div className={styles.paper} style={{ zoom: zoom / 100 }}>
                <Suspense fallback={<div className={`${styles.loading} motion-safe:animate-pulse`} role="status"><span className="sr-only">Loading preview</span></div>}>
                  {children}
                </Suspense>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
