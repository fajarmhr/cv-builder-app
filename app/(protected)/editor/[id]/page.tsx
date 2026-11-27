"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useResumeStore } from "@/lib/store/resume-store";
import { useAutoSave } from "@/lib/hooks/useAutoSave";
import { EditorLayout } from "@/components/editor/EditorLayout";
import { SectionEditor } from "@/components/editor/SectionEditor";
import { CVPreview } from "@/components/preview/CVPreview";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ArrowLeft,
  ChevronDown,
  Save,
  Undo2,
  Redo2,
  Check,
  Loader2,
  AlertCircle,
  FileDown,
  Pencil,
} from "lucide-react";
import { toast } from "sonner";
import { TemplateSelector } from "@/components/editor/TemplateSelector";
import { TemplateCustomizer } from "@/components/editor/TemplateCustomizer";
import { CVPhotoControl } from "@/components/editor/CVPhotoControl";
import { ShareDialog } from "@/components/editor/ShareDialog";
import styles from "@/components/editor/editor-workspace.module.css";

export default function EditorPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const {
    resume,
    isDirty,
    isSaving,
    canUndo,
    canRedo,
    loadResume,
    updateTitle,
    save,
    undo,
    redo,
  } = useResumeStore();

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editTitleValue, setEditTitleValue] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const renameButton = useRef<HTMLButtonElement>(null);
  const titleInput = useRef<HTMLInputElement>(null);

  // Auto-save
  useAutoSave();

  // Load resume
  useEffect(() => {
    async function load() {
      try {
        await loadResume(id);
      } catch {
        setError("Resume not found");
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, [id, loadResume]);

  // Keyboard shortcuts
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      const isCmd = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      if (isCmd && key === "s") {
        e.preventDefault();
        save().catch(() => toast.error("Failed to save"));
      }
      if (isCmd && key === "z" && e.target !== titleInput.current) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    },
    [save, undo, redo]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  // Export DOCX
  async function handleExportDocx() {
    if (!resume) return;
    setIsExporting(true);
    try {
      if (isDirty) await save();
      const res = await fetch("/api/export/docx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeId: resume.id }),
      });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const filenameMatch = disposition.match(/filename="?([^"]+)"?/);
      const filename = filenameMatch?.[1] || `CV_${resume.id}.docx`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("DOCX exported");
    } catch {
      toast.error("Failed to export DOCX");
    } finally {
      setIsExporting(false);
    }
  }

  // Export PDF
  async function handleExportPdf() {
    if (!resume) return;
    setIsExportingPdf(true);
    try {
      if (isDirty) await save();
      const res = await fetch("/api/export/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeId: resume.id }),
      });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const filenameMatch = disposition.match(/filename="?([^"]+)"?/);
      const filename = filenameMatch?.[1] || `CV_${resume.id}.pdf`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("PDF exported");
    } catch (error) {
      console.error("PDF export failed:", error);
      toast.error("Failed to export PDF");
    } finally {
      setIsExportingPdf(false);
    }
  }

  // Title editing
  function startEditTitle() {
    setEditTitleValue(resume?.title || "");
    setIsEditingTitle(true);
  }

  function saveTitleEdit() {
    const trimmed = editTitleValue.trim();
    if (trimmed && trimmed !== resume?.title) {
      updateTitle(trimmed);
    }
    setIsEditingTitle(false);
  }

  if (isLoading) {
    return (
      <div className={`dashboard-shell ${styles.workspace}`} aria-busy="true">
        <span className="sr-only" role="status">Loading résumé</span>
        <div className={styles.header}>
          <div className={styles.headerInner} aria-hidden="true">
            <div className={`animate-pulse ${styles.loadingLine}`} />
            <div className={`animate-pulse ${styles.loadingTitle}`} />
          </div>
        </div>
        <div className={styles.loadingGrid} aria-hidden="true">
          <div className={`animate-pulse ${styles.loadingPanel}`} />
          <div className={`animate-pulse ${styles.loadingPaper}`} />
        </div>
      </div>
    );
  }

  if (error || !resume) {
    return (
      <div className={`dashboard-shell ${styles.workspace} ${styles.emptyState}`}>
        <h1>{error || "Résumé not found"}</h1>
        <Button asChild className={styles.primaryButton}>
          <Link href="/dashboard"><ArrowLeft aria-hidden="true" /> Back to dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className={`dashboard-shell ${styles.workspace}`}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link
            href="/dashboard"
            className={styles.backLink}
            onNavigate={async (event) => {
              if (!isDirty) return;
              event.preventDefault();
              try {
                await save();
              } catch {
                toast.error("Couldn't save changes before leaving");
              }
              router.push("/dashboard");
            }}
          >
            <ArrowLeft aria-hidden="true" /> My résumés
          </Link>
          <div className={styles.headerRow}>
            <div className={styles.documentHeading}>
              <div className={styles.titleRow}>
                <h1 className={isEditingTitle ? "sr-only" : styles.title}>{resume.title}</h1>
                {isEditingTitle ? (
                  <input
                    ref={titleInput}
                    aria-label="Résumé title"
                    className={styles.titleInput}
                    value={editTitleValue}
                    onChange={(event) => setEditTitleValue(event.target.value)}
                    onBlur={saveTitleEdit}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") saveTitleEdit();
                      else if (event.key === "Escape") setIsEditingTitle(false);
                      else return;
                      event.preventDefault();
                      requestAnimationFrame(() => renameButton.current?.focus());
                    }}
                    autoFocus
                  />
                ) : (
                  <Button type="button" ref={renameButton} variant="ghost" size="icon" className={styles.iconButton} onClick={startEditTitle} aria-label="Rename résumé" title="Rename résumé">
                    <Pencil aria-hidden="true" />
                  </Button>
                )}
              </div>
              <span className={styles.saveStatus} data-dirty={isDirty && !isSaving} role="status">
                {isSaving ? <Loader2 className="motion-safe:animate-spin" aria-hidden="true" /> : isDirty ? <AlertCircle aria-hidden="true" /> : <Check aria-hidden="true" />}
                {isSaving ? "Saving…" : isDirty ? "Unsaved changes" : "All changes saved"}
              </span>
            </div>
            <div className={styles.actions} role="group" aria-label="Résumé actions">
              <Button
                variant="outline"
                className={styles.actionButton}
                onClick={() => save().catch(() => toast.error("Failed to save"))}
                disabled={isSaving || !isDirty}
                title="Save (Ctrl+S)"
              >
                <Save aria-hidden="true" /> Save
              </Button>
              <ShareDialog resumeId={resume.id} />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button className={styles.primaryButton} disabled={isExporting || isExportingPdf}>
                    <FileDown aria-hidden="true" />
                    {isExporting || isExportingPdf ? "Exporting…" : "Export"}
                    <ChevronDown aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-40 rounded-xl">
                  <DropdownMenuItem onSelect={handleExportPdf}>Download PDF</DropdownMenuItem>
                  <DropdownMenuItem onSelect={handleExportDocx}>Download DOCX</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
          <div className={styles.toolbar}>
            <div className={styles.designTools} role="group" aria-label="Document design">
              <TemplateSelector />
              <TemplateCustomizer />
              <CVPhotoControl />
            </div>
            <div className={styles.historyTools} role="group" aria-label="Edit history">
              <Button variant="ghost" size="icon" className={styles.iconButton} onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)">
                <Undo2 aria-hidden="true" />
              </Button>
              <Button variant="ghost" size="icon" className={styles.iconButton} onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">
                <Redo2 aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </header>
      <EditorLayout formPanel={<SectionEditor />} previewPanel={<CVPreview />} />
    </div>
  );
}
