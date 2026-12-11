import type { Metadata } from "next";
import { TrackForm } from "@/components/forms/TrackForm";
import { LayoutDashboard, ShieldCheck } from "lucide-react";
import page from "@/components/forms/formPage.module.css";
import { BannerChip, BannerChips, PageBanner } from "@/components/layout/PageBanner/PageBanner";
import banner from "@/components/layout/PageBanner/PageBanner.module.css";
import { routes } from "@/config/site";

export const metadata: Metadata = {
  title: "Track your order",
  description: "Look up your order with its order number and mobile number.",
};

const stages = [
  { title: "Artwork review", detail: "Pre-press checks your files" },
  { title: "Printing", detail: "Your order is in production" },
  { title: "Quality check", detail: "Checked against a QC list" },
  { title: "Dispatched", detail: "Courier details shared" },
  { title: "Delivered", detail: "Signed for at your address" },
];

/** SF-TRK-01 · Track order (public lookup): banner, the lookup form rising into it, the stages beside it. */
export default function TrackPage() {
  return (
    <>
      <PageBanner
        crumbs={[{ label: "Home", href: "/" }, { label: "Track order" }]}
        overline="Track order"
        title="Where’s my order?"
        lead="Enter your order number and the mobile number you ordered with. Signed-in customers see every order in their account."
        tone="ocean"
        overlap
      >
        <BannerChips label="Tracking options">
          <BannerChip href={routes.signIn} icon={<LayoutDashboard size={16} aria-hidden="true" />}>
            Sign in to see all orders
          </BannerChip>
          <BannerChip icon={<ShieldCheck size={16} aria-hidden="true" />}>Order details need an OTP check</BannerChip>
        </BannerChips>
      </PageBanner>

      <div className={banner.body}>
        <div className={`container ${page.layout}`}>
          <div className={`${page.form} ${banner.raised}`}>
            <TrackForm />
          </div>
          <aside className={page.aside} aria-labelledby="stages-title">
            <p id="stages-title" className={`t-overline ${page.asideTitle}`}>
              The stages you&apos;ll see
            </p>
            <ol className={page.timeline}>
              {stages.map((stage, index) => (
                <li key={stage.title}>
                  <span className={page.dot} aria-hidden="true">
                    {index + 1}
                  </span>
                  <div>
                    <h2 className="t-h5">{stage.title}</h2>
                    <p className="t-body-s">{stage.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </div>
    </>
  );
}
