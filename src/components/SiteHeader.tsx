"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function SiteHeader() {
  const pathname = usePathname();
  const isHome = pathname === "/";

  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeHash, setActiveHash] = useState<string>("");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    const onResize = () => {
      if (window.innerWidth >= 860) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    if (!isHome || !("IntersectionObserver" in window)) {
      setActiveHash("");
      return;
    }

    const targets = ["#plans", "#samples", "#faq", "#contact"]
      .map((id) => document.querySelector(id))
      .filter((el): el is Element => Boolean(el));

    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveHash(`#${entry.target.id}`);
          }
        }
      },
      { rootMargin: "-30% 0px -55% 0px" }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [isHome]);

  return (
    <header className={`site-header${scrolled ? " is-scrolled" : ""}`}>
      <div className="container site-header__inner">
        <Link href="/" className="site-logo">
          <span className="site-logo__mark" aria-hidden="true">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="8" y1="13" x2="16" y2="13" />
              <line x1="8" y1="17" x2="13" y2="17" />
            </svg>
          </span>
          <span>ResumeHelp</span>
        </Link>

        <button
          type="button"
          className={`nav-toggle${menuOpen ? " is-open" : ""}`}
          aria-expanded={menuOpen}
          aria-controls="primary-nav"
          aria-label="Toggle navigation menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span className="nav-toggle__bar" aria-hidden="true" />
          <span className="nav-toggle__bar" aria-hidden="true" />
          <span className="nav-toggle__bar" aria-hidden="true" />
        </button>

        <nav
          id="primary-nav"
          className={`site-nav${menuOpen ? " is-open" : ""}`}
          aria-label="Main navigation"
        >
          <ul className="site-nav__list">
            <li>
              <Link
                href={isHome ? "#plans" : "/#plans"}
                className={`site-nav__link${isHome && activeHash === "#plans" ? " is-active" : ""}`}
                onClick={() => setMenuOpen(false)}
              >
                Plans
              </Link>
            </li>
            <li>
              <Link
                href={isHome ? "#samples" : "/#samples"}
                className={`site-nav__link${isHome && activeHash === "#samples" ? " is-active" : ""}`}
                onClick={() => setMenuOpen(false)}
              >
                Samples
              </Link>
            </li>
            <li>
              <Link
                href="/free-resume-check"
                className={`site-nav__link${pathname === "/free-resume-check" ? " is-active" : ""}`}
                onClick={() => setMenuOpen(false)}
              >
                Free Check
              </Link>
            </li>
            <li>
              <Link
                href={isHome ? "#faq" : "/#faq"}
                className={`site-nav__link${isHome && activeHash === "#faq" ? " is-active" : ""}`}
                onClick={() => setMenuOpen(false)}
              >
                FAQ
              </Link>
            </li>
            <li>
              <a
                href="#contact"
                className={`site-nav__link${activeHash === "#contact" ? " is-active" : ""}`}
                onClick={() => setMenuOpen(false)}
              >
                Contact
              </a>
            </li>
            <li className="site-nav__cta-item">
              <Link
                href="/order"
                className="btn btn--primary btn--sm site-nav__cta"
                onClick={() => setMenuOpen(false)}
              >
                Order Resume
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
