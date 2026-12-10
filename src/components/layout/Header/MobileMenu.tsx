"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { routes } from "@/config/site";
import type { SiteChrome } from "@/lib/chrome";
import { NavAnchor } from "./NavAnchor";
import styles from "./Header.module.css";

/** Figma "SF-NAV-01-M · Menu drawer" — the header menu on phones; Categories folds open. */
export function MobileMenu({ chrome }: { chrome: SiteChrome }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panelId = useId();

  // Close on navigation and on Escape; lock page scroll while open.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className={styles.menuButton}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
      </button>

      {open ? <div className={styles.drawerScrim} onClick={() => setOpen(false)} aria-hidden="true" /> : null}
      <nav id={panelId} className={styles.drawer} data-open={open} aria-label="Menu" hidden={!open}>
        <ul className={styles.drawerList}>
          {chrome.main
            .filter((item) => item.mobile !== false)
            .map((item) =>
              item.kind === "categories" ? (
                <li key="categories">
                  <details className={styles.drawerFold}>
                    <summary className="t-label-l">
                      {item.label}
                      <ChevronDown size={18} aria-hidden="true" className={styles.chevron} />
                    </summary>
                    <ul>
                      {item.categories.map((category) => (
                        <li key={category.href}>
                          <Link href={category.href} className="t-label-m">
                            {category.name}
                          </Link>
                          <ul className={styles.drawerProducts}>
                            {category.products.map((product) => (
                              <li key={product.href}>
                                <Link href={product.href} className="t-body-s">
                                  {product.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              ) : (
                <li key={item.href + item.label}>
                  <NavAnchor link={item} className="t-label-l" />
                </li>
              ),
            )}
        </ul>
        <p className={`t-overline ${styles.drawerHeading}`}>Account & help</p>
        <ul className={styles.drawerList}>
          <li>
            <Link href={routes.signIn} className="t-label-l">
              Sign in
            </Link>
          </li>
          <li>
            <Link href={routes.track} className="t-label-l">
              Track order
            </Link>
          </li>
        </ul>
        <a href={chrome.contact.phoneHref} className={`t-label-m ${styles.drawerPhone}`}>
          Call {chrome.contact.phone} · {chrome.contact.hours}
        </a>
      </nav>
    </>
  );
}
