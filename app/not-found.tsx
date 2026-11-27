import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="app-main" tabIndex={-1} className="dashboard-shell grid min-h-dvh place-items-center px-5 py-12">
      <div className="w-full max-w-md border-t-2 border-[var(--c-accent)] py-8">
        <h1 className="text-4xl leading-tight text-[var(--c-ink)]">Page not found</h1>
        <p className="mt-3 max-w-xs text-[var(--c-muted)]">Check the address, or return to CV Builder to choose a template.</p>
        <Button asChild className="app-primary mt-6">
          <Link href="/dashboard"><ArrowLeft aria-hidden="true" /> Browse templates</Link>
        </Button>
      </div>
    </main>
  );
}
