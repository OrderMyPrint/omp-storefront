"use client";

import { useEffect } from "react";

/**
 * On tablet and desktop, keeps the header's main row in view while scrolling (the announcement and
 * help bar scroll away) and marks the header once the page has scrolled, so it can show a light shadow.
 * On phones the header scrolls away with the page.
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
      header.style.setProperty("--omp-header-collapse", `${collapse}px`);
      // On phones the header scrolls away with the page, so nothing needs to clear it.
      const sticky = getComputedStyle(header).position === "sticky";
      root.style.setProperty("--omp-header-height", sticky ? `${header.offsetHeight - collapse}px` : "0px");
      // The whole header as first seen (all breakpoints) — the homepage hero fills the rest of the screen.
      root.style.setProperty("--omp-header-full", `${header.offsetHeight}px`);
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
