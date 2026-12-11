import type { Metadata } from "next";
import { CheckCircle2, Phone } from "lucide-react";
import { QuoteForm } from "@/components/forms/QuoteForm";
import page from "@/components/forms/formPage.module.css";
import { BannerChip, BannerChips, PageBanner } from "@/components/layout/PageBanner/PageBanner";
import banner from "@/components/layout/PageBanner/PageBanner.module.css";
import { getProducts } from "@/lib/catalogue";
import { getSiteChrome } from "@/lib/chrome";

export const metadata: Metadata = {
  title: "Bulk & corporate quotes",
  description: "Request one quotation for several print products. Accept, decline or ask questions online.",
};

type Props = { searchParams: Promise<{ product?: string }> };

/** How a quotation travels — the same promise as the banner lead, step by step. */
const STEPS = [
  { title: "Send one request", body: "List every product and quantity in one go, with any size, paper or finish notes." },
  { title: "We price it", body: "Our sales team prepares a quotation and sends it to your mobile number or email." },
  { title: "Review it online", body: "Accept, decline or ask questions — revisions happen in the same thread." },
  { title: "It becomes your order", body: "An accepted quote turns straight into an order, with no re-keying." },
];

/** SF-QUO-01 · Bulk quote request: banner, the request form rising into it, and how it works beside it. */
export default async function QuotePage({ searchParams }: Props) {
  const [{ product }, products, chrome] = await Promise.all([searchParams, getProducts(), getSiteChrome()]);
  return (
    <>
      <PageBanner
        crumbs={[{ label: "Home", href: "/" }, { label: "Bulk & corporate quotes" }]}
        overline="Bulk & corporate"
        title="Request a quotation"
        lead="Send one request for several products. Our sales team prices it, revises it with you, and turns your accepted quote into an order — no re-keying."
        tone="berry"
        overlap
      >
        <BannerChips label="What you get">
          {["Multi-item quotations with artwork", "Accept, decline or ask questions online", "Credit terms for approved companies"].map(
            (item) => (
              <BannerChip key={item} icon={<CheckCircle2 size={16} aria-hidden="true" />}>
                {item}
              </BannerChip>
            ),
          )}
        </BannerChips>
      </PageBanner>

      <div className={banner.body}>
        <div className={`container ${page.layout}`}>
          <div className={`${page.form} ${banner.raised}`}>
            <QuoteForm products={products.map(({ slug, name }) => ({ slug, name }))} initialProduct={product} />
          </div>

          <aside className={page.aside} aria-labelledby="quote-how">
            <p id="quote-how" className={`t-overline ${page.asideTitle}`}>
              How it works
            </p>
            <ol className={page.timeline}>
              {STEPS.map((step, index) => (
                <li key={step.title}>
                  <span className={page.dot} aria-hidden="true">
                    {index + 1}
                  </span>
                  <div>
                    <h2 className="t-h5">{step.title}</h2>
                    <p className="t-body-s">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className={page.way}>
              <span className={page.tile} data-tone="yellow">
                <Phone size={22} aria-hidden="true" />
              </span>
              <div>
                <h2 className="t-h5">Prefer to talk it through?</h2>
                <a href={chrome.contact.phoneHref} className={page.phone}>
                  {chrome.contact.phone}
                </a>
                <p className="t-body-s">{chrome.contact.hours}</p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
