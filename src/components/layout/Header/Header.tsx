import Link from "next/link";
import { User } from "lucide-react";
import { Logo } from "@/components/ui/Logo/Logo";
import { routes } from "@/config/site";
import type { SiteChrome } from "@/lib/chrome";
import { CartLink } from "./CartLink";
import { CategoriesMenu } from "./CategoriesMenu";
import { HeaderScroll } from "./HeaderScroll";
import { InstallApp } from "./InstallApp";
import { MobileMenu } from "./MobileMenu";
import { NavAnchor } from "./NavAnchor";
import { SearchForm } from "./SearchForm";
import styles from "./Header.module.css";

/**
 * Figma "Header / Desktop | Tablet | Mobile" — one row: logo, menu, search (with voice), sign in, cart
 * (docs/approvals/header-menu-approval.md). Menu items come from the admin (Navigation › Header menu).
 */
export function Header({ chrome }: { chrome: SiteChrome }) {
  return (
    <header className={styles.header} data-site-header>
      <HeaderScroll />
      {chrome.announcement ? (
        <div className={styles.announcement} role="region" aria-label="Announcement" data-header-collapse>
          <div className="container t-label-s">
            {chrome.announcement.href ? (
              <a href={chrome.announcement.href} rel={chrome.announcement.external ? "noopener noreferrer" : undefined}>
                {chrome.announcement.message}
              </a>
            ) : (
              chrome.announcement.message
            )}
          </div>
        </div>
      ) : null}
      <div className={`container ${styles.mainRow}`}>
        <MobileMenu chrome={chrome} />
        <Logo size="header" className={styles.logo} />
        <nav className={styles.mainNav} aria-label="Main">
          <ul className={styles.navList}>
            {chrome.main.map((item) =>
              item.kind === "categories" ? (
                <li key="categories">
                  <CategoriesMenu label={item.label} categories={item.categories} />
                </li>
              ) : (
                <li key={item.href + item.label}>
                  <NavAnchor link={item} className={`t-label-m ${styles.navLink}`} />
                </li>
              ),
            )}
          </ul>
        </nav>
        <SearchForm className={styles.search} />
        <div className={styles.actions}>
          <Link href={routes.signIn} className={`t-label-m ${styles.action} ${styles.hideMobile}`}>
            <User size={20} aria-hidden="true" />
            Sign in
          </Link>
          <InstallApp />
          <CartLink />
        </div>
      </div>
      <div className={styles.spectrumRule} aria-hidden="true" />
    </header>
  );
}
