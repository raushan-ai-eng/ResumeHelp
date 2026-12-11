"use client";

import { useEffect } from "react";

export function HomeEffects() {
  useEffect(() => {
    document.body.classList.add("has-mobile-sticky");

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const handleHashClick = (event: Event) => {
      const anchor = event.currentTarget as HTMLAnchorElement;
      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("#")) return;

      if (href === "#") {
        event.preventDefault();
        window.scrollTo({
          top: 0,
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
        return;
      }

      const target = document.querySelector(href);
      if (target instanceof HTMLElement) {
        event.preventDefault();
        target.scrollIntoView({
          behavior: prefersReducedMotion ? "auto" : "smooth",
          block: "start",
        });
        if (target.hasAttribute("tabindex")) {
          target.focus({ preventScroll: true });
        }
      }
    };

    const hashAnchors = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')
    );
    hashAnchors.forEach((anchor) =>
      anchor.addEventListener("click", handleHashClick)
    );

    const stickyCta = document.querySelector<HTMLElement>("[data-sticky-cta]");
    const watchedSections = [
      document.getElementById("plans"),
      document.getElementById("order"),
    ].filter((el): el is HTMLElement => Boolean(el));

    let stickyObserver: IntersectionObserver | null = null;
    if (stickyCta && watchedSections.length > 0 && "IntersectionObserver" in window) {
      const visibleSections = new Set<string>();
      stickyObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              visibleSections.add(entry.target.id);
            } else {
              visibleSections.delete(entry.target.id);
            }
          });
          stickyCta.hidden = visibleSections.size > 0;
        },
        { threshold: 0.05 }
      );
      watchedSections.forEach((section) => stickyObserver?.observe(section));
    }

    return () => {
      document.body.classList.remove("has-mobile-sticky");
      hashAnchors.forEach((anchor) =>
        anchor.removeEventListener("click", handleHashClick)
      );
      stickyObserver?.disconnect();
    };
  }, []);

  return null;
}
