import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { legalLinks, legalReviewNotice, type LegalDocument } from "@/content/legal";

export function LegalPage({ document }: { document: LegalDocument }) {
  return (
    <div className="site-frame legal-frame">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="legal-header">
        <div className="site-shell legal-header-inner">
          <Link href="/" className="legal-home-link" aria-label="Daily Habit Fitness Gym home">
            <Image src="/brand/daily-habit-mark.png" alt="" width={40} height={40} />
            <span>Back to Daily Habit</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main id="main-content" className="legal-main">
        <article className="site-shell legal-article" aria-labelledby="legal-title">
          <span className="stitch-eyebrow">Daily Habit Fitness Gym</span>
          <h1 id="legal-title">{document.title}</h1>
          <p className="legal-updated">Last updated: {document.lastUpdated}</p>
          <p className="legal-review-notice" role="note">{legalReviewNotice}</p>
          <p className="legal-summary">{document.summary}</p>

          {document.sections.map((section) => (
            <section key={section.heading} className="legal-section">
              <h2>{section.heading}</h2>
              {section.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              {section.items ? (
                <ul>
                  {section.items.map((item) => <li key={item}>{item}</li>)}
                </ul>
              ) : null}
            </section>
          ))}
        </article>
      </main>

      <footer className="legal-footer">
        <nav className="site-shell legal-footer-inner" aria-label="Legal">
          {legalLinks.map(([label, href]) => (
            <Link key={href} href={href} aria-current={href === `/${document.slug}` ? "page" : undefined}>{label}</Link>
          ))}
          <Link href="/">Home</Link>
        </nav>
      </footer>
    </div>
  );
}
