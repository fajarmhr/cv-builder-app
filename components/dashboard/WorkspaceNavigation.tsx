"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelsTopLeft, Settings2 } from "lucide-react";

const linkClass = "relative inline-flex min-h-10 items-center gap-2 rounded-lg px-2.5 text-sm font-medium text-[var(--c-muted)] outline-none transition-colors after:absolute after:inset-x-2.5 after:bottom-0.5 after:h-0.5 after:rounded-full after:bg-transparent hover:bg-[var(--c-surface-2)] hover:text-[var(--c-ink)] focus-visible:ring-2 focus-visible:ring-[var(--c-ring)] data-[active]:font-semibold data-[active]:text-[var(--c-ink)] data-[active]:after:bg-[var(--c-accent)]";

export function WorkspaceNavigation({ isGuest, isAdmin }: { isGuest: boolean; isAdmin: boolean }) {
  const pathname = usePathname();
  const dashboardActive = pathname === "/dashboard";
  const adminActive = pathname === "/admin" || pathname.startsWith("/admin/");

  return (
    <nav aria-label="Main navigation">
      <ul className="flex items-center gap-0.5 sm:gap-1">
        <li>
          <Link
            href="/dashboard"
            aria-current={dashboardActive ? "page" : undefined}
            data-active={dashboardActive || undefined}
            className={linkClass}
          >
            <PanelsTopLeft aria-hidden="true" className="size-4" />
            <span className="sr-only sm:not-sr-only">{isGuest ? "Templates" : "Dashboard"}</span>
          </Link>
        </li>
        {isAdmin && (
          <li>
            <Link
              href="/admin"
              aria-current={pathname === "/admin" ? "page" : undefined}
              data-active={adminActive || undefined}
              className={linkClass}
            >
              <Settings2 aria-hidden="true" className="size-4" />
              <span className="sr-only sm:not-sr-only">Admin</span>
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}
