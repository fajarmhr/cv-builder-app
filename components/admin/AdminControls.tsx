"use client";

import { useId, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import styles from "./admin.module.css";

export function AdminBackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={styles.back}>
      <ArrowLeft aria-hidden="true" size={15} />
      {children}
    </Link>
  );
}

export function AdminLoadingRows({ label }: { label: string }) {
  return (
    <div role="status" className="space-y-5 p-6">
      <span className="sr-only">{label}</span>
      {[1, 2, 3].map((row) => (
        <div key={row} aria-hidden="true" className="flex items-center justify-between gap-5 border-b border-[var(--c-line)] pb-5 last:border-0 last:pb-0">
          <div className="w-1/2 space-y-2">
            <Skeleton className="h-4 w-3/4 motion-reduce:animate-none" />
            <Skeleton className="h-3 w-1/2 motion-reduce:animate-none" />
          </div>
          <Skeleton className="h-8 w-16 motion-reduce:animate-none" />
        </div>
      ))}
    </div>
  );
}

export function AdminDeleteButton({
  label,
  title,
  detail,
  pending,
  disabled,
  iconOnly = false,
  onDelete,
}: {
  label: string;
  title: string;
  detail: string;
  pending: boolean;
  disabled: boolean;
  iconOnly?: boolean;
  onDelete: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const titleId = `${id}-title`;
  const detailId = `${id}-detail`;

  return (
    <>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        className={`${styles.action} ${styles.delete}`}
        disabled={disabled}
        onClick={() => dialog.current?.showModal()}
      >
        {pending ? <Loader2 size={16} aria-hidden="true" className="animate-spin motion-reduce:animate-none" /> : <Trash2 size={16} aria-hidden="true" />}
        {iconOnly ? null : label}
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby={titleId}
        aria-describedby={detailId}
        onClose={(event) => {
          const result = event.currentTarget.returnValue;
          event.currentTarget.returnValue = "";
          if (result === "delete") onDelete();
        }}
      >
        <h1 id={titleId} className="break-words text-[1.8rem]">{title}</h1>
        <p id={detailId} className="mt-2 whitespace-normal text-sm leading-relaxed text-[var(--c-muted)]">
          {detail} This action is permanent.
        </p>
        <form method="dialog" className="mt-6 flex flex-wrap justify-end gap-2">
          <Button variant="outline" type="submit" value="cancel" autoFocus className="h-11">
            Cancel
          </Button>
          <Button variant="destructive" type="submit" value="delete" className="h-11">
            Delete permanently
          </Button>
        </form>
      </dialog>
    </>
  );
}

const adminDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function formatAdminDate(value: string) {
  return adminDate.format(new Date(value));
}
