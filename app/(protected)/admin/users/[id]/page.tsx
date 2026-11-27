"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminBackLink, AdminDeleteButton, AdminLoadingRows, formatAdminDate } from "@/components/admin/AdminControls";
import styles from "@/components/admin/admin.module.css";

interface AdminUserDetail {
  id: string;
  username: string;
  fullName: string;
  role: string;
  createdAt: string;
  updatedAt: string;
}

interface AdminResumeItem {
  id: string;
  title: string;
  templateId: string;
  personName: string | null;
  isPublished: boolean;
  shareToken: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <UserDetail key={id} id={id} />;
}

function UserDetail({ id }: { id: string }) {
  const router = useRouter();
  const [user, setUser] = useState<AdminUserDetail | null>(null);
  const [resumes, setResumes] = useState<AdminResumeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchUser = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/users/${id}`);
      const data = await res.json();
      if (res.status === 404) {
        setError(null);
        return;
      }
      if (!res.ok) throw new Error(data.error || "Failed to load user");
      setUser(data.user);
      setResumes(data.resumes || []);
      setError(null);
    } catch {
      setError("Could not load the account. Try again.");
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  async function handleDeleteResume(resume: AdminResumeItem) {
    setDeletingId(resume.id);
    try {
      const res = await fetch(`/api/admin/resumes/${resume.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to delete résumé");
      setResumes((prev) => prev.filter((r) => r.id !== resume.id));
      toast.success("Résumé deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete résumé");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleDeleteUser() {
    if (!user) return;
    const label = `${user.fullName} (@${user.username})`;
    setDeletingId(user.id);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to delete user");
      toast.success(`Deleted ${label}`);
      router.push("/admin");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete user");
      setDeletingId(null);
    }
  }

  return (
    <div className={`dashboard-shell ${styles.shell}`}>
      <div className={styles.container}>
        <AdminBackLink href="/admin">All users</AdminBackLink>
        <header className={styles.hero}>
          <div>
            <p className="eyebrow mb-2 text-[var(--c-accent)]">Account details</p>
            <h1 className={styles.title}>{user?.fullName ?? (isLoading || error ? "User account" : "User not found")}</h1>
            {user && (
              <p className="mt-3 text-sm text-[var(--c-muted)] [overflow-wrap:anywhere]">
                @{user.username} · Joined <time dateTime={user.createdAt}>{formatAdminDate(user.createdAt)}</time>
                {user.role === "ADMIN" && <span className="ml-2 font-semibold text-[var(--c-accent)]">Admin</span>}
              </p>
            )}
          </div>
          {user && (
            <div className="justify-self-start">
              <AdminDeleteButton
                label="Delete account"
                title={`Delete ${user.fullName}?`}
                detail={`This removes @${user.username} and all ${resumes.length} of their résumés.`}
                pending={deletingId === user.id}
                disabled={deletingId !== null}
                onDelete={() => void handleDeleteUser()}
              />
            </div>
          )}
        </header>

        {(isLoading || error || user) && (
          <section className={styles.panel} aria-labelledby="admin-resumes-heading" aria-busy={isLoading}>
            <header className={styles.panelHeader}>
              <h2 id="admin-resumes-heading" className="text-[1.65rem] leading-none">Résumés</h2>
              {user && <span className="text-sm tabular-nums text-[var(--c-muted)]">{resumes.length} total</span>}
            </header>
            {isLoading ? (
              <AdminLoadingRows label="Loading account and résumés" />
            ) : error ? (
              <div className={styles.status}>
                <p role="alert" className="text-sm text-[var(--c-danger)]">{error}</p>
                <Button type="button" onClick={() => { setIsLoading(true); void fetchUser(); }}>Try again</Button>
              </div>
            ) : resumes.length === 0 ? (
              <div className={styles.status}>
                <FileText size={22} aria-hidden="true" className="text-[var(--c-accent)]" />
                <p className="font-display text-2xl">No résumés yet</p>
              </div>
            ) : (
              <div className={styles.tableScroller} role="region" aria-labelledby="admin-resumes-heading" tabIndex={0}>
                <table className={styles.table} role="table">
                  <thead>
                    <tr>
                      <th scope="col">Résumé</th>
                      <th scope="col">Sharing</th>
                      <th scope="col">Updated</th>
                      <th scope="col" className={styles.actions}>Actions</th>
                    </tr>
                  </thead>
                  <tbody role="rowgroup">
                    {resumes.map((resume) => (
                      <tr key={resume.id} role="row">
                        <th scope="row" role="rowheader">
                          <Link href={`/admin/resumes/${resume.id}`} className={`${styles.focus} rounded-sm font-semibold hover:text-[var(--c-accent)]`}>
                            {resume.title}
                          </Link>
                          <p className="text-sm text-[var(--c-muted)]">
                            {resume.personName ? `${resume.personName} · ` : ""}{resume.templateId}
                          </p>
                        </th>
                        <td role="cell" className="text-sm text-[var(--c-ink-2)]">
                          <span className={styles.mobileLabel}>Sharing</span>
                          {resume.isPublished ? "Published" : "Private"}
                        </td>
                        <td role="cell" className="text-sm tabular-nums text-[var(--c-muted)]">
                          <span className={styles.mobileLabel}>Updated</span>
                          <time dateTime={resume.updatedAt}>{formatAdminDate(resume.updatedAt)}</time>
                        </td>
                        <td role="cell" className={styles.actions}>
                          <div>
                            <Link href={`/admin/resumes/${resume.id}`} className={styles.action} aria-label={`View ${resume.title}`}>
                              View <ArrowRight size={15} aria-hidden="true" />
                            </Link>
                            <AdminDeleteButton
                              label={`Delete ${resume.title}`}
                              title={`Delete ${resume.title}?`}
                              detail="This removes the résumé and its public link."
                              pending={deletingId === resume.id}
                              disabled={deletingId !== null}
                              iconOnly
                              onDelete={() => void handleDeleteResume(resume)}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
