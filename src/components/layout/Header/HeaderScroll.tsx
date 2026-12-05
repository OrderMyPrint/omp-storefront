"use client";

import { useEffect } from "react";

/**
 * Keeps the header's main row in view while scrolling (the announcement and help bar scroll away)
 * and marks the header once the page has scrolled, so it can show a light shadow.
 * Also publishes the visible header height as --omp-header-height for other sticky panels.
 */
export function HeaderScroll() {
  useEffect(() => {
    const header = document.querySelector<HTMLElement>("[data-site-header]");
    if (!header) return;
    const root = document.documentElement;
    let collapse = 0;

    const measure = () => {
      collapse = 0;
      header.querySelectorAll<HTMLElement>("[data-header-collapse]").forEach((part) => {
        collapse += part.offsetHeight;
      });
      header.style.top = `${-collapse}px`;
      root.style.setProperty("--omp-header-height", `${header.offsetHeight - collapse}px`);
      onScroll();
    };
    const onScroll = () => {
      header.dataset.scrolled = String(window.scrollY > collapse + 2);
    };

    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    resize?.observe(header);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    measure();
    return () => {
      resize?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
    };
  }, []);

  return null;
}
