"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cx } from "@/lib/cx";
import styles from "./ProductTabs.module.css";

/** Figma PDP lower tabs: Description · Specifications · Artwork guide · FAQ. */
export function ProductTabs({ tabs }: { tabs: { id: string; label: string; content: ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0].id);
  // Phones show the tabs folded behind a "Product details" button; wider screens always show them.
  const [open, setOpen] = useState(false);

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    const next = tabs[(index + delta + tabs.length) % tabs.length];
    setActive(next.id);
    document.getElementById(`tab-${next.id}`)?.focus();
  };

  return (
    <div className={cx(styles.tabs, !open && styles.folded)}>
      <button
        type="button"
        className={cx("t-label-l", styles.toggle)}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        Product details
        <ChevronDown size={20} aria-hidden="true" />
      </button>
      <div role="tablist" aria-label="Product information" className={styles.list}>
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            role="tab"
            type="button"
            aria-selected={active === tab.id}
            aria-controls={`panel-${tab.id}`}
            tabIndex={active === tab.id ? 0 : -1}
            className={cx("t-label-l", styles.tab, active === tab.id && styles.active)}
            onClick={() => setActive(tab.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          id={`panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${tab.id}`}
          hidden={active !== tab.id}
          className={styles.panel}
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
