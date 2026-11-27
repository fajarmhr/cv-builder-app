import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { WorkspaceNavigation } from "@/components/dashboard/WorkspaceNavigation";
import { WorkspaceGuestProvider } from "@/components/dashboard/WorkspaceSession";
import { getCurrentUser } from "@/lib/auth";

// NOTE: This layout no longer redirects guests. Browsing the dashboard and
// templates is open to everyone; editing is gated by app/(protected)/editor/layout.tsx.
export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  return (
    <div className="min-h-dvh bg-[var(--c-bg)]">
      <header className="sticky top-0 z-40 border-b border-[var(--c-line)] bg-[var(--c-surface)]/90 backdrop-blur-lg">
        <div className="mx-auto flex h-[calc(4rem-1px)] max-w-7xl items-center gap-2 px-3 sm:gap-6 sm:px-6 lg:px-8">
          <Link
            href="/dashboard"
            className="inline-flex min-h-10 min-w-0 items-center gap-2 rounded-md font-display text-xl leading-none tracking-[-0.025em] text-[var(--c-ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--c-ring)]"
          >
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-[var(--c-accent)]" />
            <span className="truncate">{process.env.NEXT_PUBLIC_APP_NAME || "CV Builder"}</span>
          </Link>
          <WorkspaceNavigation isGuest={!user} isAdmin={user?.role === "ADMIN"} />
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-3">
            <ThemeToggle />
            {user ? (
              <>
                <span className="hidden max-w-40 truncate border-l border-[var(--c-line)] pl-3 text-sm text-[var(--c-muted)] sm:block">
                  {user.fullName}
                </span>
                <LogoutButton />
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg px-2.5 text-sm font-medium text-[var(--c-ink-2)] outline-none transition-colors hover:bg-[var(--c-surface-2)] focus-visible:ring-2 focus-visible:ring-[var(--c-ring)] sm:px-3.5"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="hidden min-h-10 items-center whitespace-nowrap rounded-full bg-[var(--c-primary)] px-4 text-sm font-semibold text-[var(--c-on-primary)] outline-none transition-colors hover:bg-[var(--c-primary-hover)] focus-visible:ring-2 focus-visible:ring-[var(--c-ring)] focus-visible:ring-offset-2 sm:inline-flex"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <WorkspaceGuestProvider isGuest={!user}>
        <main id="app-main" tabIndex={-1} className="scroll-mt-16 outline-none">{children}</main>
      </WorkspaceGuestProvider>
    </div>
  );
}
