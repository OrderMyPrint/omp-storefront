import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardCheck, FileSearch, Headphones, type LucideIcon } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs/Breadcrumbs";
import { Button } from "@/components/ui/Button/Button";
import { ContentBlocks } from "@/components/content/ContentBlocks";
import { routes, site } from "@/config/site";
import type { ContentBlock, ContentPage, CtaBandBlock, ImageTextBlock } from "@/lib/content";
import styles from "./About.module.css";

/*
 * SF-ABOUT · About us, laid out like the Director's reference (Keraeva's About page): banner, story split,
 * statement, feature strip, journey timeline, mission & vision, numbered reasons, people, call to action.
 * Title, overline, lead, the "How we work" story and the call to action come from the admin when the page
 * exists there; every other line is fixed copy that only states what the site already does.
 */

const FALLBACK = {
  overline: "About us",
  title: "About us",
  lead: "Order My Print helps individuals, businesses and corporate teams across India order print online — with a clear price before you pay and a person checking every file.",
  story: {
    heading: "How we work",
    body: "You configure your product online and see the price, quantity tiers and GST straight away. Our pre-press team reviews every file before printing, each order is checked against a quality list, and you can follow every stage until it reaches your door.",
    image: {
      url: "/images/process.png",
      alt: "A proof sheet of visiting cards with crop marks and colour patches, ready to check against the approved design",
    },
  },
  cta: {
    heading: "Ready to print?",
    body: "Browse our products and configure yours in minutes.",
    label: "Shop products",
    href: routes.products,
  },
};

const STRIP = [
  { lead: "GST", caption: "Shown before checkout, with an invoice for every order" },
  { lead: "Pre-press", caption: "A person reviews every file before it is printed" },
  { lead: "Live", caption: "Tracking for every stage, from artwork to delivery" },
];

const JOURNEY = [
  { title: "Configure", detail: "Pick size, stock, finish and quantity — the price and GST update as you choose." },
  { title: "Upload artwork", detail: "Add your print-ready file now, or upload and replace it after checkout." },
  { title: "Pre-press review", detail: "Our team checks your file against the artwork guidelines before printing." },
  { title: "Print & QC", detail: "Your order is printed and checked against a quality list." },
  { title: "Dispatch & track", detail: "Follow every stage in your account until it reaches your door." },
];

const MISSION = {
  heading: "Our mission",
  body: "Make professional printing easy to order for individuals, businesses and corporate teams across India — with honest prices and careful work.",
  points: [
    "Show the full price, GST included, before you pay",
    "Have a person check every file",
    "Keep you informed at every stage",
  ],
};

const VISION = {
  heading: "Our vision",
  body: "To be the print partner people come back to — where ordering print is clear, quick and dependable.",
  points: [
    "Products configured online in minutes",
    "Bulk and corporate orders handled by quotation",
    "Quality that is checked, not assumed",
  ],
};

const REASONS = [
  { title: "Transparent pricing", body: "See the price, quantity tiers and GST as you configure — before you pay." },
  {
    title: "Pre-press review",
    body: "A person reviews every file, so problems are caught before anything is printed.",
  },
  { title: "Order tracking", body: "Follow each stage, from artwork to delivery, in your account." },
  { title: "Bulk & corporate quotes", body: "Larger orders get a quotation you can review and accept online." },
];

const PEOPLE: { icon: LucideIcon; role: string; body: string }[] = [
  {
    icon: FileSearch,
    role: "Pre-press",
    body: "Checks your artwork against our guidelines and flags anything that would not print well.",
  },
  {
    icon: ClipboardCheck,
    role: "Production & QC",
    body: "Prints your order and checks it against a quality list before it is dispatched.",
  },
  {
    icon: Headphones,
    role: "Customer support",
    body: `Answers your questions on ${site.phone.display}, ${site.hours}.`,
  },
];

/** The headline with its last word in the brand spectrum, like the homepage hero. */
function Headline({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);
  const last = words.pop();
  return (
    <h1 className={styles.title}>
      {words.length ? `${words.join(" ")} ` : null}
      <span className={styles.highlight}>{last}</span>
    </h1>
  );
}

export function About({ page }: { page: ContentPage | null }) {
  const blocks = page?.blocks.filter((b) => b.visible !== false) ?? [];
  const storyBlock = blocks.find((b): b is ImageTextBlock => b.type === "imageText");
  const ctaBlock = blocks.find((b): b is CtaBandBlock => b.type === "ctaBand");
  const otherBlocks: ContentBlock[] = blocks.filter((b) => b !== storyBlock && b !== ctaBlock);

  const title = page?.title ?? FALLBACK.title;
  const overline = page?.overline ?? FALLBACK.overline;
  const lead = page?.lead ?? FALLBACK.lead;
  const story = storyBlock
    ? {
        heading: storyBlock.heading,
        body: storyBlock.body,
        image: storyBlock.image ?? FALLBACK.story.image,
      }
    : FALLBACK.story;
  const cta = ctaBlock
    ? {
        heading: ctaBlock.heading,
        body: ctaBlock.body ?? "",
        label: ctaBlock.primary?.label ?? FALLBACK.cta.label,
        href: ctaBlock.primary?.href ?? FALLBACK.cta.href,
      }
    : FALLBACK.cta;

  return (
    <>
      {/* 1 · Banner */}
      <section className={styles.banner} aria-labelledby="about-title" data-page-banner="">
        <div className={styles.bannerCrumbs}>
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: title }]} />
        </div>
        <div className={`container ${styles.bannerInner}`}>
          <p className={`t-overline ${styles.overline}`}>{overline}</p>
          <div id="about-title">
            <Headline text={title} />
          </div>
          <p className={`t-body-l ${styles.lead}`}>{lead}</p>
          <nav aria-label="About us quick links" className={styles.quickLinks}>
            <Link href={routes.products} className={styles.quickLink}>
              Shop products <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link href={routes.quote} className={styles.quickLink}>
              Bulk &amp; corporate quotes <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link href={routes.contact} className={styles.quickLink}>
              Contact us <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </section>

      <div className={styles.page}>
        {/* 2 · Story split */}
        <section className={`container ${styles.story}`} aria-labelledby="about-story">
          <div className={styles.storyMedia} data-reveal>
            <div className={styles.storyPhoto}>
              <Image
                src={story.image.url}
                alt={story.image.alt}
                fill
                priority
                sizes="(max-width: 959px) 100vw, 560px"
              />
            </div>
            <p className={`t-label-m ${styles.storyBadge}`}>
              <CheckCircle2 size={18} aria-hidden="true" /> Every file checked by a person
            </p>
          </div>
          <div className={styles.storyText} data-reveal>
            <p className={`t-overline ${styles.eyebrow}`}>Printing across India</p>
            <h2 id="about-story" className="t-h2">
              {story.heading}
            </h2>
            <p className="t-body-l">{story.body}</p>
            <ul className={styles.checks}>
              {["GST shown before checkout", "Every file reviewed by a person", "Every stage tracked to your door"].map(
                (item) => (
                  <li key={item} className="t-label-m">
                    <CheckCircle2 size={20} aria-hidden="true" />
                    {item}
                  </li>
                ),
              )}
            </ul>
          </div>
        </section>

        {/* 3 · Statement */}
        <section className={`container ${styles.statement}`} data-reveal aria-labelledby="about-statement">
          <h2 id="about-statement" className={styles.statementTitle}>
            Where a clear price meets a <span className={styles.highlightDark}>careful print</span>.
          </h2>
          <p className="t-body-l">
            Order My Print makes ordering print as simple as ordering anything else online — without losing the human
            check that makes print come out right.
          </p>
        </section>

        {/* 4 · Feature strip */}
        <section className="container" aria-label="What every order includes">
          <ul className={styles.strip} data-reveal="stagger">
            {STRIP.map((item) => (
              <li key={item.lead} className={styles.stripItem}>
                <span className={styles.stripLead}>{item.lead}</span>
                <span className="t-body-m">{item.caption}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 5 · Journey */}
        <section className={styles.journey} aria-labelledby="about-journey">
          <div className="container">
            <div className={styles.sectionHead} data-reveal>
              <p className={`t-overline ${styles.eyebrowLight}`}>From file to doorstep</p>
              <h2 id="about-journey" className="t-h2">
                How an order travels
              </h2>
            </div>
            <ol className={styles.steps} data-reveal="stagger">
              {JOURNEY.map((step, index) => (
                <li key={step.title} className={styles.step}>
                  <span className={styles.stepDot} aria-hidden="true">
                    {index + 1}
                  </span>
                  <h3 className="t-h4">{step.title}</h3>
                  <p className="t-body-m">{step.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 6 · Mission & vision */}
        <section className={`container ${styles.purpose}`} aria-labelledby="about-purpose">
          <div className={styles.sectionHead} data-reveal>
            <p className={`t-overline ${styles.eyebrow}`}>What drives us</p>
            <h2 id="about-purpose" className="t-h2">
              Our purpose
            </h2>
          </div>
          <div className={styles.purposeGrid} data-reveal="stagger">
            {[MISSION, VISION].map((block, index) => (
              <article key={block.heading} className={styles.purposeCard} data-tone={index === 0 ? "navy" : "light"}>
                <h3 className="t-h3">{block.heading}</h3>
                <p className="t-body-l">{block.body}</p>
                <ul className={styles.checks}>
                  {block.points.map((point) => (
                    <li key={point} className="t-label-m">
                      <CheckCircle2 size={20} aria-hidden="true" />
                      {point}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        {/* 7 · Why Order My Print */}
        <section className={`container ${styles.why}`} aria-labelledby="about-why">
          <div className={styles.sectionHead} data-reveal>
            <p className={`t-overline ${styles.eyebrow}`}>Why choose us</p>
            <h2 id="about-why" className="t-h2">
              Why Order My Print
            </h2>
          </div>
          <ol className={styles.reasons} data-reveal="stagger">
            {REASONS.map((reason, index) => (
              <li key={reason.title} className={styles.reason}>
                <span className={styles.reasonNumber} aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="t-h4">{reason.title}</h3>
                <p className="t-body-m">{reason.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* 8 · People */}
        <section className={`container ${styles.people}`} aria-labelledby="about-people">
          <div className={styles.sectionHead} data-reveal>
            <p className={`t-overline ${styles.eyebrow}`}>Our team</p>
            <h2 id="about-people" className="t-h2">
              Who looks after your order
            </h2>
            <p className="t-body-l">
              Three teams handle every order, from the file you upload to the box at your door.
            </p>
          </div>
          <ul className={styles.roles} data-reveal="stagger">
            {PEOPLE.map(({ icon: Icon, role, body }) => (
              <li key={role} className={styles.role}>
                <span className={styles.roleIcon} aria-hidden="true">
                  <Icon size={26} />
                </span>
                <h3 className="t-h4">{role}</h3>
                <p className="t-body-m">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        {otherBlocks.length ? (
          <div className="container">
            <ContentBlocks blocks={otherBlocks} inline />
          </div>
        ) : null}

        {/* 9 · Call to action */}
        <section className="container" aria-labelledby="about-cta">
          <div className={styles.cta} data-reveal>
            <div className={styles.ctaText}>
              <h2 id="about-cta" className="t-h2">
                {cta.heading}
              </h2>
              {cta.body ? <p className="t-body-l">{cta.body}</p> : null}
            </div>
            <div className={styles.ctaActions}>
              <Button href={cta.href} variant="pop" icon={ArrowRight}>
                {cta.label}
              </Button>
              <Button href={routes.quote} variant="popLight">
                Get a bulk quote
              </Button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
