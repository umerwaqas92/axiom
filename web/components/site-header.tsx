"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Close, LogoMark, Menu } from "./icons";

const links = [
  { label: "Product", href: "#product" },
  { label: "Solutions", href: "#solutions" },
  { label: "Platform", href: "#platform" },
  { label: "Customers", href: "#customers" },
  { label: "Pricing", href: "#pricing" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [banner, setBanner] = useState(true);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      {banner && (
        <div className="relative z-50 bg-ink-900 text-white">
          <div className="container-x relative flex h-10 items-center justify-center gap-3 pr-10 text-[12.5px] sm:pr-5">
            <span className="hidden rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-white/80 sm:inline">
              New
            </span>
            <p className="truncate text-white/85">
              <span className="sm:hidden">Axiom Voice is here — now on phone.</span>
              <span className="hidden sm:inline">
                Axiom Voice is here — natural phone support, same agent, same knowledge.
              </span>
            </p>
            <a
              href="#platform"
              className="hidden items-center gap-1 font-medium text-white underline-offset-4 hover:underline sm:inline-flex"
            >
              See what&apos;s new <ArrowRight className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={() => setBanner(false)}
              aria-label="Dismiss announcement"
              className="absolute right-4 text-white/50 transition hover:text-white"
            >
              <Close className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled
            ? "border-b border-ink-200/70 bg-paper/85 backdrop-blur-xl"
            : "border-b border-transparent bg-transparent"
        }`}
      >
        <div className="container-x flex h-[72px] items-center justify-between">
          <a href="#" className="shrink-0" aria-label="Axiom home">
            <LogoMark />
          </a>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="rounded-full px-3.5 py-2 text-[13.5px] font-medium text-ink-600 transition hover:bg-ink-100/60 hover:text-ink-900"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            <a href="/login" className="btn-ghost px-3.5 py-2">
              Sign in
            </a>
            <a href="/demo" className="btn-primary group px-4 py-2.5">
              Book a demo
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </a>
          </div>

          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-full border border-ink-200 bg-white/70 lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Toggle menu"
          >
            {open ? <Close className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {open && (
        <div
          className="fixed inset-x-0 bottom-0 z-30 overflow-y-auto bg-paper px-5 pb-10 pt-4 lg:hidden"
          style={{ top: banner ? 112 : 72 }}
        >
          <nav className="flex flex-col" aria-label="Mobile">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setOpen(false)}
                className="border-b border-ink-200/70 py-4 text-lg font-medium"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-6 grid gap-3">
            <a href="/demo" onClick={() => setOpen(false)} className="btn-primary w-full">
              Book a demo <ArrowRight className="h-4 w-4" />
            </a>
            <a href="/login" onClick={() => setOpen(false)} className="btn-secondary w-full">
              Sign in
            </a>
          </div>
        </div>
      )}
    </>
  );
}
