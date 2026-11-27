"use client";

import { useState, useEffect, useCallback, useContext, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ResumeGrid, type ResumeListItem } from "@/components/dashboard/ResumeGrid";
import { WorkspaceGuestContext } from "@/components/dashboard/WorkspaceSession";
import { TemplateThumbnail } from "@/components/editor/TemplateThumbnail";
import { getAllTemplates } from "@/components/templates/TemplateRegistry";
import { SAMPLE_RESUME, SAMPLE_CONFIG } from "@/lib/sample-resume";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Upload, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { CVUploader } from "@/components/upload/CVUploader";

/* Persuasion + trust copy for the guest landing. */
const BENEFITS = [
  "Clears ATS filters",
  "US · UK · EU formats",
  "One private link",
  "Ready in minutes",
];
const ATS_SYSTEMS = [
  "Workday",
  "Greenhouse",
  "Lever",
  "Taleo",
  "SuccessFactors",
  "iCIMS",
  "Ashby",
];

export default function DashboardPage() {
  const router = useRouter();
  const isAnonymous = useContext(WorkspaceGuestContext);
  const [resumes, setResumes] = useState<ResumeListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [showAllTemplates, setShowAllTemplates] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);

  const fetchResumes = useCallback(async () => {
    try {
      const res = await fetch("/api/resumes");
      if (res.status === 401) {
        setSessionEnded(true);
        router.refresh();
        return;
      }
      if (!res.ok) throw new Error("Couldn't load résumés");
      const data = await res.json();
      setResumes(data.resumes || []);
    } catch {
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!isAnonymous && !sessionEnded) void fetchResumes();
  }, [fetchResumes, isAnonymous, sessionEnded]);

  async function handleCreateNew() {
    setIsCreating(true);
    try {
      const res = await fetch("/api/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (!res.ok) throw new Error("Couldn't create résumé");
      const { resume } = await res.json();
      router.push(`/editor/${resume.id}`);
    } catch {
      toast.error("Failed to create resume");
      setIsCreating(false);
    }
  }

  async function handleDuplicate(id: string) {
    try {
      const res = await fetch(`/api/resumes/${id}/duplicate`, { method: "POST" });
      if (!res.ok) throw new Error("Couldn't duplicate résumé");
      const data = await res.json();
      if (data.resume) {
        setResumes((prev) => [
          {
            id: data.resume.id,
            title: data.resume.title,
            templateId: data.resume.templateId,
            personName: data.resume.personalInfo?.name || null,
            isPublished: data.resume.isPublished ?? false,
            updatedAt: data.resume.updatedAt,
            createdAt: data.resume.createdAt,
          },
          ...prev,
        ]);
        toast.success("Resume duplicated");
      }
    } catch {
      toast.error("Failed to duplicate resume");
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/resumes/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Couldn't delete résumé");
      setResumes((prev) => prev.filter((r) => r.id !== id));
      toast.success("Resume deleted");
    } catch {
      toast.error("Failed to delete resume");
    }
  }

  async function handleTitleChange(id: string, newTitle: string) {
    try {
      const res = await fetch(`/api/resumes/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle }),
      });
      if (!res.ok) throw new Error("Couldn't rename résumé");
      const { resume } = await res.json();
      setResumes((prev) =>
        prev.map((r) => (r.id === id ? { ...r, title: resume.title, updatedAt: resume.updatedAt } : r))
      );
    } catch {
      toast.error("Failed to rename resume");
    }
  }

  function handlePublicationChange(id: string, isPublished: boolean) {
    setResumes((prev) => prev.map((resume) => resume.id === id ? { ...resume, isPublished } : resume));
  }

  function clearSearch() {
    setSearchQuery("");
    searchInput.current?.focus();
  }

  function retryLoading() {
    setIsLoading(true);
    setLoadError(false);
    void fetchResumes();
  }

  /* ─────────────── Guest view: browse templates, no login ─────────────── */
  if (isAnonymous || sessionEnded) {
    const templates = getAllTemplates();
    const sampleProfile = SAMPLE_RESUME.personalInfo;
    // Show a curated first three; "Browse all" expands the rest in place.
    const visibleTemplates = showAllTemplates ? templates : templates.slice(0, 3);
    return (
      <div className="dashboard-shell relative min-h-[calc(100dvh-4rem)] overflow-hidden">
        {/* floating accent glow for depth */}
        <div
          aria-hidden
          className="soft-float pointer-events-none absolute -right-40 -top-32 h-[36rem] w-[36rem] rounded-full bg-[var(--c-accent)]/12 blur-[150px]"
        />

        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          {/* ── Hero ── */}
          <div className="grid items-center gap-12 lg:grid-cols-[1.45fr_1fr]">
            <div className="reveal-up max-w-xl">
              <p className="eyebrow mb-3">
                ATS templates · curated for international recruiters
              </p>
              <h1 className="text-balance text-[2.5rem] leading-[1.04] text-[var(--c-ink)] sm:text-6xl">
                Build an ATS-ready CV that travels.
              </h1>
              <p className="mt-5 max-w-lg text-base leading-7 text-[var(--c-muted)]">
                One résumé, formatted to clear the filters at Workday, Greenhouse
                and Lever, and ready to share across US, UK and EU hiring teams
                from a single private link.
              </p>

              {/* benefit chips */}
              <div className="mt-6 flex flex-wrap gap-1.5">
                {BENEFITS.map((b) => (
                  <span
                    key={b}
                    className="rounded-full border border-[var(--c-border)] bg-[var(--c-surface)] px-2.5 py-1 font-mono text-[10px] text-[var(--c-ink-2)] shadow-sm"
                  >
                    {b}
                  </span>
                ))}
                <span className="rounded-full border border-[var(--c-accent)]/40 bg-[var(--c-accent)]/[0.08] px-2.5 py-1 font-mono text-[10px] text-[var(--c-accent)]">
                  Free to start
                </span>
              </div>

              {/* CTAs */}
              <div className="mt-7 flex flex-wrap gap-2.5">
                <Button asChild className="rounded-full bg-[var(--c-primary)] px-5 font-semibold text-[var(--c-on-primary)] shadow-sm motion-safe:hover:-translate-y-0.5 hover:bg-[var(--c-primary-hover)]">
                  <Link href="/register">
                    Start building, free
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="rounded-full border-[var(--c-border)] bg-[var(--c-surface)] px-5 text-[var(--c-ink-2)] shadow-sm hover:bg-[var(--c-surface-3)]"
                >
                  <Link href="/login">Log in</Link>
                </Button>
              </div>
              <p className="mt-4 font-mono text-xs text-[var(--c-muted-2)]">
                Free to start. No credit card. Export to PDF or DOCX anytime.
              </p>
            </div>

            {/* spotlight résumé card */}
            <div
              className="reveal-up relative mx-auto hidden w-full max-w-sm lg:block"
              style={{ "--i": 1 } as React.CSSProperties}
            >
              <div className="absolute -top-3 right-2 z-10 flex items-center gap-2 rounded-full bg-[var(--c-primary)] px-3.5 py-2 font-mono text-[11px] text-[var(--c-on-primary)] shadow-xl">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--c-accent)]" />
                shared via 1 private link
              </div>
              <div className="overflow-hidden rounded-2xl border border-[var(--c-border)] bg-[var(--c-surface)] p-6 shadow-2xl">
                {/* header */}
                <p
                  className="text-lg text-[var(--c-ink)]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {sampleProfile?.name}
                </p>
                <p className="mt-0.5 text-[13px] text-[var(--c-ink-2)]">
                  {sampleProfile?.title}
                </p>
                <p className="mt-1.5 font-mono text-[10px] text-[var(--c-muted-2)]">
                  {sampleProfile?.email} · {sampleProfile?.address}
                </p>

                {/* summary */}
                <p className="eyebrow mb-2 mt-5">Summary</p>
                <div className="space-y-1.5">
                  <span className="block h-1.5 w-full rounded-full bg-[var(--c-ink)]/10" />
                  <span className="block h-1.5 w-[88%] rounded-full bg-[var(--c-ink)]/10" />
                  <span className="block h-1.5 w-[72%] rounded-full bg-[var(--c-ink)]/10" />
                </div>

                {/* experience */}
                <p className="eyebrow mb-2 mt-5">Experience</p>
                <div className="space-y-1.5">
                  <span className="block h-1.5 w-[94%] rounded-full bg-[var(--c-ink)]/10" />
                  <span className="block h-1.5 w-full rounded-full bg-[var(--c-ink)]/10" />
                  <span className="block h-1.5 w-[64%] rounded-full bg-[var(--c-ink)]/10" />
                </div>

                {/* skill chips */}
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {SAMPLE_RESUME.skills.slice(0, 3).map((skill) => (
                    <span
                      key={skill.id}
                      className="rounded-full border border-[var(--c-border)] bg-[var(--c-surface-3)] px-2.5 py-1 font-mono text-[10px] text-[var(--c-ink-2)]"
                    >
                      {skill.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ── Trust marquee ── */}
          <div
            className="reveal-up mt-14 overflow-hidden border-y border-[var(--c-line)] py-4"
            style={{ "--i": 2 } as React.CSSProperties}
          >
            <p className="eyebrow mb-3">
              Parses cleanly into the systems recruiters actually use
            </p>
            <p className="sr-only">{ATS_SYSTEMS.join(", ")}</p>
            <div aria-hidden="true" className="marquee-track flex font-mono text-sm text-[var(--c-muted)]">
              {[...ATS_SYSTEMS, ...ATS_SYSTEMS].map((name, i) => (
                <span key={i} className="whitespace-nowrap pr-12">
                  {name}
                </span>
              ))}
            </div>
          </div>

          {/* ── Template gallery ── */}
          <div
            className="reveal-up mt-14"
            style={{ "--i": 3 } as React.CSSProperties}
          >
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow mb-1.5">
                  {`${templates.length} formats, all single-column & ATS-clean`}
                </p>
                <h2 className="text-3xl text-[var(--c-ink)]">
                  Pick a starting point.
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAllTemplates((v) => !v)}
                aria-expanded={showAllTemplates}
                aria-controls="template-gallery"
                className="rounded-sm font-mono text-xs text-[var(--c-accent)] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[var(--c-ring)]"
              >
                {showAllTemplates ? "Show fewer ↑" : "Browse all →"}
              </button>
            </div>

            <div id="template-gallery" className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {visibleTemplates.map((t, i) => (
                <Link
                  key={t.id}
                  href={`/templates/${t.id}`}
                  className="group rounded-2xl border border-[var(--c-border)] bg-[var(--c-surface)] p-3 shadow-sm outline-none transition-all motion-safe:hover:-translate-y-1 hover:shadow-xl focus-visible:ring-2 focus-visible:ring-[var(--c-ring)]"
                  style={
                    { "--thumb-scale": "0.34", "--i": i } as React.CSSProperties
                  }
                >
                  <div aria-hidden="true" className="mb-3 overflow-hidden rounded-lg">
                    <TemplateThumbnail
                      templateId={t.id}
                      resume={SAMPLE_RESUME}
                      config={SAMPLE_CONFIG}
                    />
                  </div>
                  <div className="flex items-center justify-between px-1 pb-1">
                    <div>
                      <p className="text-sm font-semibold text-[var(--c-ink)]">
                        {t.name}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-[var(--c-muted)]">
                        {t.description}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs text-[var(--c-muted-2)] transition-colors group-hover:text-[var(--c-accent)]">
                      Use →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ─────────────── Member view: your résumés ─────────────── */
  return (
    <div className="dashboard-shell min-h-[calc(100dvh-4rem)]">
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12 lg:px-8 lg:pb-24">
        <header className="relative isolate overflow-hidden rounded-3xl border border-[var(--c-border)] bg-[var(--c-surface)] px-5 pb-7 pt-8 sm:px-8 sm:pb-9 sm:pt-10 lg:px-10">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-40 -z-10 size-96 rounded-full bg-[var(--c-accent)]/12 blur-[90px]" />
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <span aria-hidden="true" className="mb-5 block h-px w-12 bg-[var(--c-accent)]" />
              <h1 className="font-display text-balance text-[2.65rem] leading-none tracking-[-0.045em] text-[var(--c-ink)] sm:text-6xl">
                Your résumés
              </h1>
              <p className="mt-3 text-sm leading-6 text-[var(--c-muted)] sm:text-base">
                Create, edit, and share each version of your CV.
              </p>
            </div>
            {!isLoading && !loadError && (
              <div className="flex flex-wrap gap-2.5">
                <CVUploader
                  trigger={
                    <Button variant="outline" className="h-11 rounded-full border-[var(--c-border)] bg-[var(--c-surface)] px-4 text-[var(--c-ink-2)] hover:bg-[var(--c-surface-3)]">
                      <Upload aria-hidden="true" className="size-4" />
                      Upload résumé
                    </Button>
                  }
                />
                <Button
                  onClick={handleCreateNew}
                  disabled={isCreating}
                  className="h-11 rounded-full bg-[var(--c-primary)] px-4 font-semibold text-[var(--c-on-primary)] hover:bg-[var(--c-primary-hover)]"
                >
                  <Plus aria-hidden="true" className="size-4" />
                  {isCreating ? "Creating…" : "New résumé"}
                </Button>
              </div>
            )}
          </div>
        </header>

        <section aria-labelledby="saved-resumes" className="mt-9 sm:mt-12">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 sm:mb-5">
            <div className="flex items-baseline gap-2.5">
              <h2 id="saved-resumes" className="font-display text-[1.75rem] tracking-[-0.025em] text-[var(--c-ink)] sm:text-3xl">Saved résumés</h2>
              {!loadError && !isLoading && <span className="text-sm tabular-nums text-[var(--c-muted)]">{resumes.length}</span>}
            </div>
            {resumes.length > 0 && (
              <div role="search" className="relative w-full sm:w-64">
                <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--c-muted)]" />
                <Input
                  ref={searchInput}
                  type="search"
                  aria-label="Search saved résumés"
                  placeholder="Search résumés"
                  className="h-10 rounded-full border-[var(--c-border)] bg-[var(--c-surface)] pl-10 pr-3.5 text-[var(--c-ink)] placeholder:text-[var(--c-muted)]"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            )}
          </div>

          {loadError ? (
            <div className="rounded-2xl border border-[var(--c-border)] bg-[var(--c-surface)] px-5 py-7 sm:px-7">
              <p role="alert" className="text-sm text-[var(--c-ink)]">We couldn&apos;t load your résumés.</p>
              <Button variant="outline" onClick={retryLoading} className="mt-3 rounded-lg">Try again</Button>
            </div>
          ) : (
            <ResumeGrid
              resumes={resumes}
              isLoading={isLoading}
              searchQuery={searchQuery}
              onClearSearch={clearSearch}
              onDuplicate={handleDuplicate}
              onDelete={handleDelete}
              onTitleChange={handleTitleChange}
              onPublicationChange={handlePublicationChange}
            />
          )}
        </section>
      </div>
    </div>
  );
}
