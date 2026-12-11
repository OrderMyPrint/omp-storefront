import type { Metadata } from "next";
import { FileCheck2, Handshake, MessageCircle, PackageSearch } from "lucide-react";
import { FaqBrowser } from "@/components/help/FaqBrowser";
import { BannerChip, BannerChips, PageBanner } from "@/components/layout/PageBanner/PageBanner";
import banner from "@/components/layout/PageBanner/PageBanner.module.css";
import { CtaBand } from "@/components/ui/CtaBand/CtaBand";
import { routes, site } from "@/config/site";
import type { FaqGroup } from "@/data/help";
import { blockOf, getFaq, getPage } from "@/lib/content";
import styles from "./help.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage("/help");
  return {
    title: page?.seo.title ?? "Help centre · FAQ",
    description:
      page?.seo.description ??
      "Answers about ordering, pricing, artwork files, delivery, payments, GST invoices and bulk quotations.",
  };
}

/** SF-HELP-01 · FAQ. Questions come from the admin FAQ; page text from Website content › Help centre. */
export default async function HelpPage() {
  const [page, faq] = await Promise.all([getPage("/help"), getFaq()]);
  const groups: FaqGroup[] | undefined = faq?.length
    ? faq.map((t) => ({ id: t.key, title: t.title, items: t.items.map((i) => ({ q: i.question, a: i.answer })) }))
    : undefined;
  const cta = blockOf(page, "ctaBand");
  return (
    <>
      <PageBanner
        crumbs={[{ label: "Home", href: "/" }, { label: "Help centre" }]}
        overline={page?.overline ?? "Help centre"}
        title={page?.title ?? "Frequently asked questions"}
        lead={page?.lead ?? "Answers about ordering, artwork, delivery, payments and bulk quotations."}
        tone="ocean"
      >
        {/* Track order left the header (docs/approvals/header-menu-approval.md); it stays one tap away here. */}
        <BannerChips label="Help shortcuts">
          <BannerChip href={routes.track} icon={<PackageSearch size={16} aria-hidden="true" />}>
            Track your order
          </BannerChip>
          <BannerChip href={routes.artworkGuidelines} icon={<FileCheck2 size={16} aria-hidden="true" />}>
            Artwork guidelines
          </BannerChip>
          <BannerChip href={routes.quote} icon={<Handshake size={16} aria-hidden="true" />}>
            Bulk &amp; corporate quotes
          </BannerChip>
          <BannerChip href={routes.contact} icon={<MessageCircle size={16} aria-hidden="true" />}>
            Contact us
          </BannerChip>
        </BannerChips>
      </PageBanner>
      <div className={banner.body}>
      <div className={`container ${styles.page}`}>
        <FaqBrowser groups={groups} />
        {cta ? (
          cta.primary ? (
            <CtaBand title={cta.heading} detail={cta.body ?? ""} cta={cta.primary.label} href={cta.primary.href} />
          ) : null
        ) : (
          <CtaBand
            title="Still need help?"
            detail={`Our team replies ${site.hours.replace("Mon–Sat", "Monday to Saturday")}.`}
            cta="Contact us"
            href={routes.contact}
          />
        )}
      </div>
      </div>
    </>
  );
}
