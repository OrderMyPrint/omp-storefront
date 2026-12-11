import type { Metadata } from "next";
import { ArrowRight, BookOpen, Clock, FileCheck2, Handshake, PackageSearch, Phone } from "lucide-react";
import Link from "next/link";
import { ContactForm } from "@/components/forms/ContactForm";
import page from "@/components/forms/formPage.module.css";
import { BannerChip, BannerChips, PageBanner } from "@/components/layout/PageBanner/PageBanner";
import banner from "@/components/layout/PageBanner/PageBanner.module.css";
import { routes, site } from "@/config/site";
import { getSiteChrome } from "@/lib/chrome";
import { getPage } from "@/lib/content";

export const metadata: Metadata = {
  title: "Contact us",
  description: `Call ${site.phone.display} (${site.hours}) or send us a message.`,
};

const QUICK = [
  {
    icon: Handshake,
    tone: "pink",
    title: "Ordering in bulk?",
    body: "Send a quotation request so the sales team has everything they need.",
    label: "Request a quote",
    href: routes.quote,
  },
  {
    icon: PackageSearch,
    tone: "yellow",
    title: "Where's my order?",
    body: "Check an order with its order number and the mobile number you ordered with.",
    label: "Track an order",
    href: routes.track,
  },
  {
    icon: FileCheck2,
    tone: "green",
    title: "Preparing artwork?",
    body: "File formats, resolution, bleed, colour and fonts — before you upload.",
    label: "Artwork guidelines",
    href: routes.artworkGuidelines,
  },
  {
    icon: BookOpen,
    tone: "blue",
    title: "Quick answers",
    body: "Ordering, artwork, delivery, payments and bulk quotations.",
    label: "Help centre",
    href: routes.help,
  },
] as const;

/** SF-HELP-02 · Contact: banner, the message form rising into it, and other ways to get help beside it. */
export default async function ContactPage() {
  const [chrome, content] = await Promise.all([getSiteChrome(), getPage("/help/contact")]);
  const contact = chrome.contact;
  return (
    <>
      <PageBanner
        crumbs={[{ label: "Home", href: "/" }, { label: "Help centre", href: routes.help }, { label: "Contact" }]}
        overline={content?.overline ?? "Help centre"}
        title={content?.title ?? "Contact us"}
        lead={content?.lead ?? "Questions about an order, artwork or pricing? We're happy to help."}
        tone="ink"
        overlap
      >
        <BannerChips label="Contact details">
          <BannerChip href={contact.phoneHref} icon={<Phone size={16} aria-hidden="true" />}>
            Call {contact.phone}
          </BannerChip>
          <BannerChip icon={<Clock size={16} aria-hidden="true" />}>{contact.hours}</BannerChip>
        </BannerChips>
      </PageBanner>

      <div className={banner.body}>
        <div className={`container ${page.layout}`}>
          <div className={`${page.form} ${banner.raised}`}>
            <ContactForm />
          </div>

          <aside className={page.aside} aria-labelledby="contact-quick">
            <p id="contact-quick" className={`t-overline ${page.asideTitle}`}>
              Before you write
            </p>
            <ul className={page.ways}>
              {QUICK.map(({ icon: Icon, tone, title, body, label, href }) => (
                <li key={href} className={page.way}>
                  <span className={page.tile} data-tone={tone}>
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="t-h5">{title}</h2>
                    <p className="t-body-s">{body}</p>
                    <Link href={href} className={`t-label-m ${page.wayLink}`}>
                      {label} <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </>
  );
}
