import Link from "next/link";
import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "@/components/ui/Breadcrumbs/Breadcrumbs";
import { cx } from "@/lib/cx";
import styles from "./PageBanner.module.css";

/** The hero's five backdrops, so each page family gets its own colour and pattern. */
export type BannerTone = "ink" | "ocean" | "berry" | "violet" | "teal";

type Props = {
  crumbs: Crumb[];
  overline?: string;
  title: string;
  lead?: ReactNode;
  tone?: BannerTone;
  /** Chips, facts or links under the lead. */
  children?: ReactNode;
  /** A framed picture on the right (desktop) — e.g. a category photo. */
  media?: ReactNode;
  /** compact: smaller title and padding, for working pages (cart, search, listings). */
  size?: "default" | "compact";
  /** Leaves room under the text for a card that rises over the banner (use `raised` from the CSS module). */
  overlap?: boolean;
};

/**
 * Navy page banner shared by the storefront's inner pages: breadcrumb, yellow overline, H1 with its last word
 * in the brand spectrum, lead, optional chips and picture, and the spectrum rule along its foot — the same
 * language as the homepage hero, About and sign-in pages.
 */
export function PageBanner({
  crumbs,
  overline,
  title,
  lead,
  tone = "ink",
  children,
  media,
  size = "default",
  overlap = false,
}: Props) {
  const words = title.trim().split(/\s+/);
  const last = words.pop();
  return (
    <section
      className={cx(styles.banner, size === "compact" && styles.compact, overlap && styles.overlap)}
      data-tone={tone}
      data-page-banner=""
    >
      <div className={styles.dim} aria-hidden="true" />
      <div className={styles.crumbs}>
        <Breadcrumbs items={crumbs} />
      </div>
      <div className={cx("container", styles.inner, media ? styles.withMedia : null)}>
        <div className={styles.text}>
          {overline ? <p className={`t-overline ${styles.overline}`}>{overline}</p> : null}
          <h1 className={styles.title}>
            {words.length ? `${words.join(" ")} ` : null}
            <span className={styles.highlight}>{last}</span>
          </h1>
          {lead ? <p className={`t-body-l ${styles.lead}`}>{lead}</p> : null}
          {children}
        </div>
        {media ? <div className={styles.media}>{media}</div> : null}
      </div>
    </section>
  );
}

/** Pill row for the banner: links and/or facts on the navy background. */
export function BannerChips({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ul className={styles.chips} aria-label={label}>
      {children}
    </ul>
  );
}

/** One chip: a link when it has an href, otherwise a plain fact. */
export function BannerChip({ href, icon, children }: { href?: string; icon?: ReactNode; children: ReactNode }) {
  const content = (
    <>
      {icon}
      {children}
    </>
  );
  let chip: ReactNode;
  if (!href) chip = <span className={styles.chip}>{content}</span>;
  else if (href.startsWith("tel:") || href.startsWith("mailto:"))
    chip = (
      <a href={href} className={cx(styles.chip, styles.chipLink)}>
        {content}
      </a>
    );
  else
    chip = (
      <Link href={href} className={cx(styles.chip, styles.chipLink)}>
        {content}
      </Link>
    );
  return <li>{chip}</li>;
}
