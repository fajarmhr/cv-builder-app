"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, FileText, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdminBackLink, AdminDeleteButton, AdminLoadingRows, formatAdminDate } from "@/components/admin/AdminControls";
import styles from "@/components/admin/admin.module.css";

interface AdminUser {
  id: string;
  username: string;
  fullName: string;
  role: string;
  resumeCount: number;
  createdAt: string;
  updatedAt: string;
}

export default function AdminPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load the user directory.");
      setUsers(data.users || []);
      setError(null);
    } catch {
      setError("Could not load the user directory. Try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  async function handleDelete(user: AdminUser) {
    const label = `${user.fullName} (@${user.username})`;
    setDeletingId(user.id);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to delete user");
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      toast.success(`Deleted ${label}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete user");
    } finally {
      setDeletingId(null);
    }
  }

  const q = query.trim().toLowerCase();
  const filtered = q
    ? users.filter(
        (u) =>
          u.username.toLowerCase().includes(q) ||
          u.fullName.toLowerCase().includes(q)
      )
    : users;

  const totalResumes = users.reduce((sum, u) => sum + u.resumeCount, 0);

  return (
    <div className={`dashboard-shell ${styles.shell}`}>
      <div className={styles.container}>
        <AdminBackLink href="/dashboard">Dashboard</AdminBackLink>
        <header className={styles.hero}>
          <div>
            <p className="eyebrow mb-2 text-[var(--c-accent)]">Administration</p>
            <h1 className={styles.title}>Users</h1>
            <p className="mt-2 max-w-md text-sm leading-6 text-[var(--c-muted)]">
              Manage registered accounts and view the résumés they own.
            </p>
          </div>
          {!isLoading && !error && (
            <dl className={styles.stats} aria-label="Directory totals">
              <div className={styles.stat}>
                <dt className="text-sm text-[var(--c-muted)]">Accounts</dt>
                <dd>{users.length}</dd>
              </div>
              <div className={styles.stat}>
                <dt className="text-sm text-[var(--c-muted)]">Résumés</dt>
                <dd>{totalResumes}</dd>
              </div>
            </dl>
          )}
        </header>

        <section className={styles.panel} aria-labelledby="admin-users-heading" aria-busy={isLoading}>
          <div className={styles.panelHeader}>
            <h2 id="admin-users-heading" className="text-[1.65rem] leading-none">User directory</h2>
            {users.length > 0 && (
              <div className={styles.search}>
                <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--c-muted)]" />
                <Input
                  aria-label="Search by name or username"
                  type="search"
                  placeholder="Name or username"
                  className="h-11 rounded-lg border-[var(--c-border)] bg-[var(--c-surface-3)] pl-10 text-[var(--c-ink)] shadow-none"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
            )}
          </div>

          {isLoading ? (
            <AdminLoadingRows label="Loading user directory" />
          ) : error ? (
            <div className={styles.status}>
              <p role="alert" className="text-sm text-[var(--c-danger)]">{error}</p>
              <Button type="button" onClick={() => { setIsLoading(true); void fetchUsers(); }}>Try again</Button>
            </div>
          ) : filtered.length === 0 ? (
            <div className={styles.status}>
              <Users aria-hidden="true" size={22} className="text-[var(--c-accent)]" />
              <p className="font-display text-2xl" role="status">{users.length === 0 ? "No accounts yet" : "No matching users"}</p>
              {query && <button type="button" className={styles.back} onClick={() => setQuery("")}>Clear search</button>}
            </div>
          ) : (
            <div className={styles.tableScroller} role="region" aria-labelledby="admin-users-heading" tabIndex={0}>
              <table className={styles.table} role="table">
                <thead>
                  <tr>
                    <th scope="col">Account</th>
                    <th scope="col">Joined</th>
                    <th scope="col">Résumés</th>
                    <th scope="col" className={styles.actions}>Actions</th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {filtered.map((user) => (
                    <tr key={user.id} role="row">
                      <th scope="row" role="rowheader">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link href={`/admin/users/${user.id}`} className={`${styles.focus} rounded-sm font-semibold hover:text-[var(--c-accent)]`}>
                            {user.fullName}
                          </Link>
                          {user.role === "ADMIN" && <span className="text-xs font-semibold text-[var(--c-accent)]">Admin</span>}
                        </div>
                        <p className="text-sm text-[var(--c-muted)]">@{user.username}</p>
                      </th>
                      <td role="cell" className="text-sm tabular-nums text-[var(--c-muted)]">
                        <span className={styles.mobileLabel}>Joined</span>
                        <time dateTime={user.createdAt}>{formatAdminDate(user.createdAt)}</time>
                      </td>
                      <td role="cell" className="text-sm tabular-nums text-[var(--c-ink-2)]">
                        <span className={styles.mobileLabel}>Résumés</span>
                        <span className="inline-flex items-center gap-1.5"><FileText size={14} aria-hidden="true" /> {user.resumeCount}</span>
                      </td>
                      <td role="cell" className={styles.actions}>
                        <div>
                          <Link href={`/admin/users/${user.id}`} className={styles.action} aria-label={`View account for ${user.fullName}`}>
                            View <ArrowRight size={15} aria-hidden="true" />
                          </Link>
                          <AdminDeleteButton
                            label={`Delete ${user.username}`}
                            title={`Delete ${user.fullName}?`}
                            detail={`This removes @${user.username} and all ${user.resumeCount} of their résumés.`}
                            pending={deletingId === user.id}
                            disabled={deletingId !== null}
                            iconOnly
                            onDelete={() => void handleDelete(user)}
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
      </div>
    </div>
  );
}
