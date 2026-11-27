"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PDFDocumentProxy } from "pdfjs-dist";

// Renders a published résumé's PDF inline with PDF.js (drawn to <canvas>), so it
// always displays in the browser — desktop or mobile — instead of triggering a
// download. The raw bytes come from /api/public/resume/[token]/pdf.
export function PdfViewerClient({ token }: { token: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const docRef = useRef<PDFDocumentProxy | null>(null);
  const renderIdRef = useRef(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  const pdfUrl = `/api/public/resume/${encodeURIComponent(token)}/pdf`;

  useEffect(() => {
    let cancelled = false;

    // Draw every page to a fresh canvas sized to the container width. Re-runs on
    // resize; a render id guards against two passes appending at once.
    async function renderAll() {
      const doc = docRef.current;
      const container = containerRef.current;
      if (!doc || !container) return;

      const myId = ++renderIdRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssWidth = Math.max(1, container.clientWidth);

      container.replaceChildren();

      for (let n = 1; n <= doc.numPages; n++) {
        if (cancelled || myId !== renderIdRef.current) return;
        const page = await doc.getPage(n);
        const unit = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: (cssWidth / unit.width) * dpr });

        const canvas = document.createElement("canvas");
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.className =
          "mb-4 block h-auto w-full rounded-[2px] bg-white shadow-[0_2px_18px_rgba(27,34,48,0.16)]";

        await page.render({ canvas, viewport }).promise;
        if (cancelled || myId !== renderIdRef.current) return;
        container.appendChild(canvas);
      }
    }

    (async () => {
      try {
        // Load the prebuilt browser module directly so Webpack does not wrap its exports a second time.
        const moduleUrl = new URL("../../node_modules/pdfjs-dist/legacy/build/pdf.min.mjs", import.meta.url);
        const pdfjs: typeof import("pdfjs-dist") = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ moduleUrl.href);
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        const res = await fetch(pdfUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.arrayBuffer();
        if (cancelled) return;

        const doc = await pdfjs.getDocument({ data }).promise;
        if (cancelled) {
          doc.destroy().catch(() => {});
          return;
        }
        docRef.current = doc;
        await renderAll();
        if (!cancelled) setStatus("ready");
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();

    let resizeTimer: ReturnType<typeof setTimeout>;
    function onResize() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (docRef.current) renderAll();
      }, 200);
    }
    window.addEventListener("resize", onResize);

    return () => {
      cancelled = true;
      clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      docRef.current?.destroy().catch(() => {});
      docRef.current = null;
    };
  }, [pdfUrl]);

  return (
    <main id="app-main" tabIndex={-1} className="dashboard-shell min-h-dvh w-full">
      <header className="sticky top-0 z-20 border-b border-[var(--c-border)] bg-[var(--c-surface)]/95">
        <div className="mx-auto flex min-h-14 max-w-[56rem] items-center justify-between gap-2 px-3 sm:px-5">
          <h1 className="inline-flex items-center gap-2 text-lg text-[var(--c-ink)]">
            <FileText size={17} className="text-[var(--c-accent)]" aria-hidden="true" /> Résumé PDF
          </h1>
          {status === "ready" && (
            <Button asChild variant="outline" size="sm" className="bg-[var(--c-surface)]">
              <a href={`${pdfUrl}?download=1`}><Download aria-hidden="true" /> Download PDF</a>
            </Button>
          )}
        </div>
      </header>

      <div className="mx-auto w-full max-w-[56rem] px-3 sm:px-5">
        <div ref={containerRef} className={status === "ready" ? "py-4" : undefined} />
      </div>

      {status === "loading" && (
        <div className="mx-auto max-w-[56rem] px-3 py-4 sm:px-5" role="status">
          <span className="sr-only">Loading résumé PDF</span>
          <div className="aspect-[210/297] border border-[var(--c-border)] bg-[var(--c-surface)] p-8 motion-safe:animate-pulse" aria-hidden="true">
            <div className="mb-8 h-6 w-1/3 rounded bg-[var(--c-surface-2)]" />
            <div className="h-3 w-3/4 rounded bg-[var(--c-surface-2)]" />
          </div>
        </div>
      )}

      {status === "error" && (
        <div className="mx-auto max-w-sm px-6 py-14" role="status">
          <h2 className="text-2xl text-[var(--c-ink)]">Résumé unavailable</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--c-muted)]">This résumé may be unpublished, or the link may be invalid.</p>
        </div>
      )}
    </main>
  );
}
