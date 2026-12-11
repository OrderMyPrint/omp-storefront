"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/Button/Button";
import { CatalogueImage } from "@/components/catalogue/CatalogueImage";
import { useCatalogue } from "@/components/catalogue/CatalogueProvider";
import { routes } from "@/config/site";
import { cx } from "@/lib/cx";
import type { HeroBlock } from "@/lib/content";
import styles from "./Hero.module.css";

const fallback: HeroBlock = {
  id: "hero",
  type: "hero",
  overline: "Premium & professional printing",
  heading: "Print that makes your brand look its best.",
  body: "Visiting cards, letter pads, envelopes, brochures, stickers, DTF transfers and corporate T-shirts — configured online with a transparent price before you order.",
  points: [],
  primary: { label: "Shop products", href: routes.products, external: false },
  secondary: { label: "Get a bulk quote", href: routes.quote, external: false },
  image: {
    url: "/images/hero.png",
    alt: "Printed visiting cards, letterheads, envelopes and round stickers in a matching navy and magenta design",
    width: 1152,
    height: 928,
  },
};

/** Six seconds a slide: time to read the headline and the button. */
const INTERVAL = 6000;

type Slide = {
  key: string;
  overline?: string;
  heading: string;
  body?: string;
  primary: { label: string; href: string } | null;
  secondary: { label: string; href: string } | null;
  image: { src: string; alt: string; catalogue: boolean; ratio: number } | null;
  tag: { label: string; value: string; note?: string } | null;
};

/**
 * Each slide's photo gets its own animated frame (Director, 2026-12-11): a morphing blob, a circle with orbiting
 * planets, a droplet with big floating drops, an arch with ripples, and a rocking card with confetti.
 */
const FRAMES = ["blob", "orbit", "drop", "arch", "confetti"] as const;

/** Each slide's background: its own gradient and pattern (Director, 2026-12-11). */
const BACKDROPS = ["ink", "ocean", "berry", "violet", "teal"] as const;
type Frame = (typeof FRAMES)[number];

/** Decorations around the photo; purely visual. */
function FrameDecor({ frame }: { frame: Frame }) {
  const count = { blob: 3, orbit: 2, drop: 3, arch: 4, confetti: 6 }[frame];
  return (
    <span className={styles.decor} aria-hidden="true">
      {frame === "orbit" ? (
        <>
          <span className={cx(styles.ring, styles.ringA)}>
            <span className={cx(styles.planet, styles.planetA)} />
            <span className={cx(styles.planet, styles.planetB)} />
          </span>
          <span className={cx(styles.ring, styles.ringB)}>
            <span className={cx(styles.planet, styles.planetC)} />
          </span>
        </>
      ) : (
        Array.from({ length: count }, (_, i) => (
          <span key={i} className={styles.bit} data-bit={i + 1}>
            {frame === "blob" && i < 2 ? "✦" : null}
          </span>
        ))
      )}
    </span>
  );
}

/** Spectrum highlight: the last three words of a long headline, or the last word of a short one. */
function splitHeading(heading: string): [string, string] {
  const words = heading.trim().split(/\s+/);
  if (words.length < 2) return [heading, ""];
  const n = words.length >= 5 ? 3 : 1;
  return [words.slice(0, -n).join(" ") + " ", words.slice(-n).join(" ")];
}

/**
 * Figma SF-HOME-01 · Hero slider (docs/approvals/homepage-v2-approval.md). Slide 1 is the hero from
 * Website content › Home › Hero; the others come from the live catalogue — one per category, with
 * its photo and the lowest "From" price in it. Header + hero fill the first screen.
 */
export function Hero({ block = fallback }: { block?: HeroBlock }) {
  const { categories, products } = useCatalogue();

  const slides: Slide[] = [
    {
      key: "hero",
      overline: block.overline,
      heading: block.heading,
      body: block.body,
      primary: block.primary,
      secondary: block.secondary,
      image: block.image
        ? {
            src: block.image.url,
            alt: block.image.alt,
            catalogue: false,
            ratio: block.image.width && block.image.height ? block.image.width / block.image.height : 4 / 3,
          }
        : null,
      tag: { label: "Visiting cards · 500 pcs", value: "₹1,652.00", note: "incl. GST · price preview" },
    },
    ...categories.slice(0, 4).map((category): Slide => {
      const cheapest = products
        .filter((product) => product.category === category.slug)
        .sort((a, b) => a.startingPrice - b.startingPrice)[0];
      return {
        key: category.slug,
        overline: category.summary,
        heading: category.name,
        body: category.lead,
        primary: { label: `Shop ${category.name}`, href: routes.category(category.slug) },
        secondary: null,
        image: { src: category.image, alt: "", catalogue: true, ratio: 16 / 9 },
        tag: cheapest ? { label: cheapest.name, value: `From ${cheapest.fromPrice}` } : null,
      };
    }),
  ];

  const [active, setActive] = useState(0);
  // Each photo's real width ÷ height, so its frame matches it and nothing is cropped.
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const measure = useCallback((key: string, img: HTMLImageElement) => {
    if (!img.naturalWidth || !img.naturalHeight) return;
    const ratio = img.naturalWidth / img.naturalHeight;
    setRatios((current) => (current[key] === ratio ? current : { ...current, [key]: ratio }));
  }, []);
  const [paused, setPaused] = useState(false); // the visitor pressed pause
  const [held, setHeld] = useState(false); // pointer over it or keyboard focus inside
  const [reduced, setReduced] = useState(true); // no autoplay until we know motion is welcome
  const touchX = useRef<number | null>(null);
  const count = slides.length;

  const go = useCallback((index: number) => setActive((index + count) % count), [count]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const playing = count > 1 && !paused && !held && !reduced;
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (document.visibilityState === "visible") go(active + 1);
    }, INTERVAL);
    return () => window.clearTimeout(timer);
  }, [playing, active, go]);

  return (
    <section
      className={styles.hero}
      aria-roledescription="carousel"
      aria-label="Featured"
      data-sticky-hero=""
      data-paused={paused || reduced}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setHeld(false)}
      onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        const start = touchX.current;
        const end = e.changedTouches[0]?.clientX;
        touchX.current = null;
        if (start == null || end == null || Math.abs(end - start) < 50) return;
        go(active + (end < start ? 1 : -1));
      }}
    >
      {/* Each slide has its own gradient and pattern behind it; they cross-fade with the slides. */}
      <div className={styles.backdrops} aria-hidden="true">
        {slides.map((slide, index) => (
          <div
            key={slide.key}
            className={styles.backdrop}
            data-bg={BACKDROPS[index % BACKDROPS.length]}
            data-active={index === active}
          />
        ))}
      </div>

      <div className={styles.slides}>
        {slides.map((slide, index) => {
          const current = index === active;
          const [lead, highlight] = splitHeading(slide.heading);
          const Heading = index === 0 ? "h1" : "h2";
          return (
            <div
              key={slide.key}
              className={cx("container", styles.slide)}
              data-active={current}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${count}`}
              aria-hidden={!current}
              inert={!current}
            >
              <div className={styles.copy}>
                {slide.overline ? (
                  <p className={`t-overline ${styles.overline}`} data-edit-field={index === 0 ? "overline" : undefined}>
                    {slide.overline}
                  </p>
                ) : null}
                <Heading
                  id={index === 0 ? "hero-title" : undefined}
                  className={`t-display-xl ${styles.title}`}
                  data-edit-field={index === 0 ? "heading" : undefined}
                >
                  {lead}
                  {highlight ? <span className={styles.highlight}>{highlight}</span> : null}
                </Heading>
                {slide.body ? (
                  <p
                    className={`t-body-l ${styles.lead} omp-hide-phone`}
                    data-edit-field={index === 0 ? "body" : undefined}
                  >
                    {slide.body}
                  </p>
                ) : null}
                <div className={styles.ctas}>
                  {slide.primary ? (
                    <Button href={slide.primary.href} variant="pop" icon={ArrowRight}>
                      {slide.primary.label}
                    </Button>
                  ) : null}
                  {slide.secondary ? (
                    <Button href={slide.secondary.href} variant="popLight">
                      {slide.secondary.label}
                    </Button>
                  ) : null}
                </div>
              </div>

              {slide.image ? (
                <div className={styles.visual} data-frame={FRAMES[index % FRAMES.length]}>
                  <div className={styles.frame}>
                    <FrameDecor frame={FRAMES[index % FRAMES.length]} />
                    {/* The frame itself: animated shape, filled with a soft blurred copy of the photo; the
                        whole photo sits inside it, at its own proportions, so nothing is cut off. */}
                    <div className={styles.photo}>
                      {slide.image.catalogue ? (
                        <CatalogueImage src={slide.image.src} alt="" fill sizes="300px" className={styles.fill} />
                      ) : (
                        <Image src={slide.image.src} alt="" fill sizes="300px" className={styles.fill} />
                      )}
                      <div
                        className={styles.pic}
                        style={{ "--ratio": ratios[slide.key] ?? slide.image.ratio } as CSSProperties}
                      >
                        {slide.image.catalogue ? (
                          <CatalogueImage
                            src={slide.image.src}
                            alt={slide.image.alt}
                            fill
                            sizes="(max-width: 1199px) 90vw, 480px"
                            onLoad={(e) => measure(slide.key, e.currentTarget)}
                          />
                        ) : (
                          <Image
                            src={slide.image.src}
                            alt={slide.image.alt}
                            fill
                            priority={index === 0}
                            sizes="(max-width: 1199px) 90vw, 480px"
                            onLoad={(e) => measure(slide.key, e.currentTarget)}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                  {slide.tag ? (
                    <div className={styles.priceCard}>
                      <p className="t-label-s">{slide.tag.label}</p>
                      <p className={`t-price-m ${styles.price}`}>{slide.tag.value}</p>
                      {slide.tag.note ? <p className="t-body-xs">{slide.tag.note}</p> : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {count > 1 ? (
        <div className={cx("container", styles.controls)}>
          <div className={styles.dots}>
            {slides.map((slide, index) => (
              <button
                key={slide.key}
                type="button"
                className={styles.dot}
                aria-current={index === active}
                aria-label={`Show slide ${index + 1} of ${count}`}
                onClick={() => go(index)}
              />
            ))}
          </div>
          <button
            type="button"
            className={styles.pause}
            aria-label={paused ? "Play slides" : "Pause slides"}
            onClick={() => setPaused((value) => !value)}
          >
            {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
          </button>
        </div>
      ) : null}
    </section>
  );
}
