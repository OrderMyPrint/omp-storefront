import type { Metadata } from "next";
import Link from "next/link";
import { FileUp, Handshake, PackageSearch, ReceiptIndianRupee, ShieldCheck } from "lucide-react";
import { SignInForm } from "@/components/forms/SignInForm";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs/Breadcrumbs";
import styles from "./signIn.module.css";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

const BENEFITS = [
  { icon: PackageSearch, title: "Track every order", detail: "See each stage from artwork check to delivery." },
  { icon: FileUp, title: "Manage your artwork", detail: "Upload or replace files after checkout." },
  { icon: ReceiptIndianRupee, title: "GST invoices", detail: "Download an invoice for every order." },
  { icon: Handshake, title: "Bulk quotations", detail: "Review and accept quotes for your team." },
];

/** SF-AUTH-01 · Sign in with mobile number + OTP: brand panel beside the form, filling the screen. */
export default function SignInPage() {
  return (
    <div className={styles.page}>
      <section className={styles.brand} aria-labelledby="sign-in-title">
        <div className={styles.brandInner}>
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Sign in" }]} />
          <p className={styles.overline}>Your account</p>
          <h1 id="sign-in-title" className={styles.title}>
            Sign in with your <span className={styles.accent}>mobile</span>
          </h1>
          <p className={styles.lead}>One account for orders, artwork, invoices and quotations.</p>
          <ul className={styles.benefits}>
            {BENEFITS.map(({ icon: Icon, title, detail }) => (
              <li key={title} className={styles.benefit}>
                <span className={styles.benefitIcon} aria-hidden="true">
                  <Icon size={20} strokeWidth={2} />
                </span>
                <span>
                  <strong>{title}</strong>
                  <span className={styles.benefitDetail}>{detail}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className={styles.trust}>
            <ShieldCheck size={16} aria-hidden="true" /> OTP sign-in · no passwords to remember or leak
          </p>
        </div>
      </section>

      <section className={styles.formSide} aria-label="Sign in form">
        <div className={styles.formInner}>
          <SignInForm />
          <p className={styles.aside}>
            Ordering for a company? <Link href="/quote">Request a bulk quote</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
