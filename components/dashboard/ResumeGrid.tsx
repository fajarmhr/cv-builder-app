"use client";

import { ResumeCard } from "./ResumeCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { FileText, SearchX } from "lucide-react";

export interface ResumeListItem {
  id: string;
  title: string;
  templateId: string;
  personName: string | null;
  isPublished: boolean;
  updatedAt: string;
  createdAt: string;
}

interface ResumeGridProps {
  resumes: ResumeListItem[];
  isLoading: boolean;
  searchQuery: string;
  onClearSearch: () => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onTitleChange: (id: string, newTitle: string) => void;
  onPublicationChange: (id: string, isPublished: boolean) => void;
}

export function ResumeGrid({
  resumes,
  isLoading,
  searchQuery,
  onClearSearch,
  onDuplicate,
  onDelete,
  onTitleChange,
  onPublicationChange,
}: ResumeGridProps) {
  if (isLoading) {
    return (
      <div role="status" className="divide-y divide-[var(--c-line)] rounded-2xl border border-[var(--c-border)] bg-[var(--c-surface)]">
        <span className="sr-only">Loading résumés</span>
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            aria-hidden="true"
            className="flex items-center gap-4 px-4 py-5 sm:px-6"
          >
            <Skeleton className="h-12 w-9 rounded-md bg-[var(--c-surface-3)] motion-reduce:animate-none" />
            <div className="flex-1 space-y-2.5">
              <Skeleton className="h-4 w-1/2 max-w-48 bg-[var(--c-surface-3)] motion-reduce:animate-none" />
              <Skeleton className="h-3 w-2/3 max-w-60 bg-[var(--c-surface-3)] motion-reduce:animate-none" />
            </div>
            <Skeleton className="hidden h-8 w-20 rounded-full bg-[var(--c-surface-3)] motion-reduce:animate-none sm:block" />
          </div>
        ))}
      </div>
    );
  }

  const query = searchQuery.trim().toLowerCase();
  const filtered = resumes.filter((r) => r.title.toLowerCase().includes(query));

  if (resumes.length === 0) {
    return (
      <div className="flex flex-col items-start gap-5 rounded-2xl border border-[var(--c-border)] bg-[var(--c-surface)] px-5 py-8 sm:flex-row sm:items-center sm:gap-6 sm:p-9">
        <div aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-xl bg-[var(--c-accent)]/10 text-[var(--c-accent)]">
          <FileText className="size-6" strokeWidth={1.5} />
        </div>
        <div>
          <h3 className="font-display text-2xl tracking-[-0.025em] text-[var(--c-ink)]">No résumés yet</h3>
          <p className="mt-1 max-w-[55ch] text-sm leading-6 text-[var(--c-muted)]">
            Start with a blank résumé or import an existing PDF or DOCX.
          </p>
        </div>
      </div>
    );
  }

  if (filtered.length === 0) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-[var(--c-border)] bg-[var(--c-surface)] px-5 py-7 text-[var(--c-muted)] sm:px-7">
        <SearchX aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[var(--c-accent)]" />
        <div className="min-w-0">
          <p role="status" className="wrap-anywhere text-sm">No résumés match &quot;{searchQuery.trim()}&quot;.</p>
          <Button variant="link" onClick={onClearSearch} className="mt-1 h-auto p-0 text-[var(--c-accent)]">Clear search</Button>
        </div>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-[var(--c-line)] rounded-2xl border border-[var(--c-border)] bg-[var(--c-surface)]">
      {filtered.map((resume) => (
        <ResumeCard
          key={resume.id}
          id={resume.id}
          title={resume.title}
          templateId={resume.templateId}
          personName={resume.personName}
          isPublished={resume.isPublished}
          updatedAt={resume.updatedAt}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
          onTitleChange={onTitleChange}
          onPublicationChange={onPublicationChange}
        />
      ))}
    </ul>
  );
}
