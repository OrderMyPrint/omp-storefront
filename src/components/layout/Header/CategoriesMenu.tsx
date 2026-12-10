"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { MenuCategory } from "@/lib/chrome";
import styles from "./Header.module.css";

/**
 * Header "Categories ▾" (docs/approvals/header-menu-approval.md): a simple dropdown —
 * each category with its products underneath, no images. Opens on click or hover;
 * closes on Escape, outside click and navigation.
 */
export function CategoriesMenu({ label, categories }: { label: string; categories: MenuCategory[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    const onClick = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  // Hover opens it for mouse users; a short delay stops it flickering when the pointer crosses the gap.
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hover = (next: boolean) => (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), next ? 80 : 180);
  };

  return (
    <div ref={root} className={styles.dropdown} onPointerEnter={hover(true)} onPointerLeave={hover(false)}>
      <button
        ref={button}
        type="button"
        className={`t-label-m ${styles.navLink}`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        {label}
        <ChevronDown size={16} aria-hidden="true" className={styles.chevron} />
      </button>
      <div id={panelId} className={styles.dropdownPanel} hidden={!open}>
        <ul className={styles.dropdownGrid}>
          {categories.map((category) => (
            <li key={category.href}>
              <Link href={category.href} className={`t-label-l ${styles.dropdownCategory}`}>
                {category.name}
              </Link>
              {category.products.length ? (
                <ul className={styles.dropdownProducts}>
                  {category.products.map((product) => (
                    <li key={product.href}>
                      <Link href={product.href} className="t-body-s">
                        {product.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
