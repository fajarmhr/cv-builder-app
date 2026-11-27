"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ShareDialog } from "@/components/editor/ShareDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getAllTemplates } from "@/components/templates/TemplateRegistry";
import { ArrowUpRight, Pencil, Copy, Trash2, MoreHorizontal } from "lucide-react";

interface ResumeCardProps {
  id: string;
  title: string;
  templateId: string;
  personName: string | null;
  isPublished: boolean;
  updatedAt: string;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onTitleChange: (id: string, newTitle: string) => void;
  onPublicationChange: (id: string, isPublished: boolean) => void;
}

const TEMPLATE_NAMES: Record<string, string> = Object.fromEntries(
  getAllTemplates().map((t) => [t.id, t.name])
);

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/* Tiny decorative résumé glyph shown at the start of each row. */
function MiniPaper() {
  return (
    <div aria-hidden="true" className="h-12 w-9 shrink-0 overflow-hidden rounded-md border border-[var(--c-border)] bg-[var(--c-surface)] motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 sm:h-14 sm:w-10">
      <div className="space-y-[3px] p-2">
        <div className="h-[3px] w-3/5 rounded-full bg-[var(--c-ink)]/35" />
        <div className="mt-1.5 h-[2px] w-full rounded-full bg-[var(--c-ink)]/12" />
        <div className="h-[2px] w-4/5 rounded-full bg-[var(--c-ink)]/12" />
        <div className="mt-1.5 h-[2px] w-2/5 rounded-full bg-[var(--c-accent)]/60" />
        <div className="h-[2px] w-full rounded-full bg-[var(--c-ink)]/12" />
        <div className="h-[2px] w-3/4 rounded-full bg-[var(--c-ink)]/12" />
      </div>
    </div>
  );
}

export function ResumeCard({
  id,
  title,
  templateId,
  personName,
  isPublished,
  updatedAt,
  onDuplicate,
  onDelete,
  onTitleChange,
  onPublicationChange,
}: ResumeCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(title);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleLinkRef = useRef<HTMLAnchorElement>(null);

  function handleTitleSave() {
    const trimmed = editTitle.trim();
    if (trimmed && trimmed !== title) {
      onTitleChange(id, trimmed);
    } else {
      setEditTitle(title);
    }
    setIsEditing(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter" && e.key !== "Escape") return;
    e.preventDefault();
    if (e.key === "Enter") handleTitleSave();
    else setIsEditing(false);
    requestAnimationFrame(() => titleLinkRef.current?.focus());
  }

  function focusTitleInput(event: Event) {
    const input = inputRef.current;
    if (!input) return;

    event.preventDefault();
    input.focus();
    input.select();
  }

  const templateName = TEMPLATE_NAMES[templateId] || templateId.toUpperCase();

  return (
    <li className="group grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-3 rounded-2xl px-4 py-4 transition-colors hover:bg-[var(--c-surface-3)] sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-4 sm:px-6 sm:py-5">
      <MiniPaper />

      <div className="min-w-0 flex-1">
        {isEditing ? (
          <input
            ref={inputRef}
            aria-label="Résumé title"
            className="w-full max-w-md rounded-sm border border-[var(--c-ring)] bg-transparent px-1.5 font-display text-2xl text-[var(--c-ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--c-ring)]"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={handleTitleSave}
            onKeyDown={handleKeyDown}
          />
        ) : (
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <h3 className="min-w-0 max-w-full font-display text-2xl leading-tight tracking-[-0.025em] text-[var(--c-ink)]">
              <Link ref={titleLinkRef} href={`/editor/${id}`} className="block truncate rounded-sm outline-none hover:text-[var(--c-accent)] focus-visible:ring-2 focus-visible:ring-[var(--c-ring)]">
                {title}
              </Link>
            </h3>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-medium ${isPublished ? "text-[var(--c-accent)]" : "text-[var(--c-muted)]"}`}
            >
              <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
              {isPublished ? "Published" : "Draft"}
            </span>
          </div>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--c-muted)]">
          <span className="wrap-anywhere">{templateName}</span>
          {personName && <><span aria-hidden="true">·</span><span className="wrap-anywhere">{personName}</span></>}
          <span aria-hidden="true">·</span>
          <time dateTime={updatedAt} className="tabular-nums">Edited {formatDate(updatedAt)}</time>
        </div>
      </div>

      <div className="col-start-2 flex flex-wrap items-center gap-1.5 sm:col-start-3">
        <ShareDialog resumeId={id} onPublicationChange={(value) => onPublicationChange(id, value)} />
        <Button
          asChild
          size="sm"
          variant="ghost"
          className="h-9 rounded-lg text-[var(--c-ink)] hover:bg-[var(--c-surface-2)] hover:text-[var(--c-accent)]"
        >
          <Link href={`/editor/${id}`} aria-label={`Edit ${title}`}>
            Edit <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`More actions for ${title}`}
              className="size-9 rounded-lg text-[var(--c-muted)] hover:bg-[var(--c-surface-2)] hover:text-[var(--c-ink)]"
            >
              <MoreHorizontal aria-hidden="true" className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onCloseAutoFocus={focusTitleInput}>
            <DropdownMenuItem onSelect={() => { setEditTitle(title); setIsEditing(true); }}>
              <Pencil aria-hidden="true" className="mr-2 size-4" />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onDuplicate(id)}>
              <Copy aria-hidden="true" className="mr-2 size-4" />
              Duplicate
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive"
              onSelect={() => setShowDeleteDialog(true)}
            >
              <Trash2 aria-hidden="true" className="mr-2 size-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete résumé</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{title}&quot;? This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                onDelete(id);
                setShowDeleteDialog(false);
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </li>
  );
}
