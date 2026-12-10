import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button/Button";
import { CheckList } from "@/components/ui/CheckList/CheckList";
import { routes } from "@/config/site";
import type { HeroBlock } from "@/lib/content";
import styles from "./Hero.module.css";

const fallback: HeroBlock = {
  id: "hero",
  type: "hero",
  overline: "Premium & professional printing",
  heading: "Print that makes your brand look its best.",
  body: "Visiting cards, letter pads, envelopes, brochures, stickers, DTF transfers and corporate T-shirts — configured online with a transparent price before you order.",
  points: [
    "Instant, server-verified price preview",
    "Upload PDF, PNG, JPEG, SVG or CorelDRAW (CDR)",
    "Bulk & corporate quotations with GST invoices",
  ],
  primary: { label: "Shop products", href: routes.products, external: false },
  secondary: { label: "Get a bulk quote", href: routes.quote, external: false },
  image: {
    url: "/images/hero.png",
    alt: "An Order My Print brand kit: letterhead, envelope, visiting cards, round stickers, a tri-fold brochure and a printed T-shirt",
    width: 1152,
    height: 928,
  },
  note: "Every file is reviewed by our pre-press team before printing.",
};

/** The last three words of a longer headline get the logo-spectrum highlight. */
function splitHeading(heading: string): [string, string] {
  const words = heading.trim().split(/\s+/);
  if (words.length < 5) return [heading, ""];
  return [words.slice(0, -3).join(" ") + " ", words.slice(-3).join(" ")];
}

/**
 * Figma SF-HOME-01 · Hero (v2, docs/approvals/homepage-v2-approval.md): dotted navy band, spectrum
 * highlight, framed photo with a hard shadow and pill buttons. Content: Website content › Home › Hero.
 */
export function Hero({ block = fallback }: { block?: HeroBlock }) {
  const [lead, highlight] = splitHeading(block.heading);
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={`container ${styles.inner}`}>
        <div className={styles.copy}>
          {block.overline ? (
            <p className={`t-overline omp-enter ${styles.overline}`} data-edit-field="overline">
              {block.overline}
            </p>
          ) : null}
          <h1
            id="hero-title"
            className={`t-display-xl omp-enter ${styles.title}`}
            style={{ "--omp-enter-delay": "80ms" } as React.CSSProperties}
            data-edit-field="heading"
          >
            {lead}
            {highlight ? <span className={styles.highlight}>{highlight}</span> : null}
          </h1>
          {block.body ? (
            <p className={`t-body-l ${styles.lead} omp-hide-phone`} data-edit-field="body">
              {block.body}
            </p>
          ) : null}
          {block.points.length ? (
            <div className="omp-hide-phone">
              <CheckList items={block.points} tone="inverse" />
            </div>
          ) : null}
          <div className={`omp-enter ${styles.ctas}`} style={{ "--omp-enter-delay": "240ms" } as React.CSSProperties}>
            {block.primary ? (
              <Button href={block.primary.href} variant="pop" icon={ArrowRight}>
                {block.primary.label}
              </Button>
            ) : null}
            {block.secondary ? (
              <Button href={block.secondary.href} variant="popLight">
                {block.secondary.label}
              </Button>
            ) : null}
          </div>
          {block.note ? <p className={`t-body-s ${styles.note} omp-hide-phone`}>{block.note}</p> : null}
        </div>

        {block.image ? (
          <div className={styles.visual}>
            <span className={`${styles.spark} ${styles.sparkA}`} aria-hidden="true">
              ✦
            </span>
            <span className={`${styles.spark} ${styles.sparkB}`} aria-hidden="true">
              ✦
            </span>
            <div className={styles.photo} data-motion="settle">
              <Image
                src={block.image.url}
                alt={block.image.alt}
                fill
                priority
                sizes="(max-width: 1199px) 100vw, 600px"
              />
            </div>
            <div
              className={`omp-enter ${styles.priceCard}`}
              style={{ "--omp-enter-delay": "500ms" } as React.CSSProperties}
            >
              <p className="t-label-s">Visiting cards · 500 pcs</p>
              <p className={`t-price-m ${styles.price}`}>₹1,652.00</p>
              <p className="t-body-xs">incl. GST · price preview</p>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
