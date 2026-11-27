import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { TemplateThumbnail } from "@/components/editor/TemplateThumbnail";
import { SAMPLE_CONFIG, SAMPLE_RESUME } from "@/lib/sample-resume";
import styles from "./auth-screen.module.css";

export function AuthScreen({
  title,
  description,
  children,
  alternate,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  alternate: React.ReactNode;
}) {
  return (
    <div className={`dashboard-shell ${styles.screen}`}>
      <header className={styles.header}>
        <Link className="app-wordmark" href="/dashboard">{process.env.NEXT_PUBLIC_APP_NAME || "CV Builder"}</Link>
        <div className={styles.headerActions}>
          <Link className="app-text-link" href="/dashboard">
            <ArrowLeft size={15} aria-hidden="true" /> Templates
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main id="app-main" tabIndex={-1} className={styles.layout}>
        <section className={styles.formPanel} aria-labelledby="auth-title">
          <h1 id="auth-title" className={styles.title}>{title}</h1>
          <p className={styles.description}>{description}</p>
          {children}
          <p className={styles.alternate}>{alternate}</p>
        </section>

        <aside className={styles.showcase} aria-label="Résumé template preview">
          <div className={styles.paper} aria-hidden="true">
            <TemplateThumbnail templateId="ats-002" resume={SAMPLE_RESUME} config={SAMPLE_CONFIG} />
          </div>
          <div className={styles.caption}>
            <span>Accent</span>
            <span>A4 résumé template</span>
          </div>
        </aside>
      </main>
    </div>
  );
}
