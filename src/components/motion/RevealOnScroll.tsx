"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Fades blocks up as they scroll into view (docs/approvals/motion-approval.md).
 * - `data-reveal` on a block reveals it as one piece.
 * - `data-reveal="stagger"` on a list reveals its children one after another.
 * Blocks already on the first screen are left alone, and nothing happens when the
 * device asks for reduced motion — so content is never hidden without JavaScript.
 */
export function RevealOnScroll() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

    const pending = new Set<HTMLElement>();
    const reveal = (block: HTMLElement) => {
      const targets = block.dataset.reveal === "stagger" ? Array.from(block.children) : [block];
      for (const target of targets) target.classList.add("is-visible");
      pending.delete(block);
      observer.unobserve(block);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) reveal(entry.target as HTMLElement);
      },
      { rootMargin: "0px 0px -10% 0px" },
    );

    // A fast fling or a jump (anchor link, End key) can pass a block without it ever
    // intersecting; anything that is now on or above the screen is shown.
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        for (const block of pending) if (block.getBoundingClientRect().top < window.innerHeight) reveal(block);
      });
    };

    const blocks = document.querySelectorAll<HTMLElement>("main [data-reveal]");
    for (const block of blocks) {
      if (block.getBoundingClientRect().top < window.innerHeight) continue;
      const targets = block.dataset.reveal === "stagger" ? Array.from(block.children) : [block];
      targets.forEach((target, index) => {
        const el = target as HTMLElement;
        el.classList.add("omp-reveal");
        if (block.dataset.reveal === "stagger")
          el.style.setProperty("--omp-reveal-delay", `${Math.min(index, 5) * 70}ms`);
      });
      pending.add(block);
      observer.observe(block);
    }
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      observer.disconnect();
      for (const el of document.querySelectorAll(".omp-reveal")) el.classList.add("is-visible");
    };
  }, [pathname]);

  return null;
}
