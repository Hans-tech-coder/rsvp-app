"use client";

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';

const LINKS = [
  { id: 'rsvp', label: 'RSVP' },
  { id: 'demo', label: 'Sample wedding' },
  { id: 'guest_pages', label: 'Guest pages' },
  { id: 'registry', label: 'Gifts' },
  { id: 'design', label: 'Design' },
  { id: 'questions', label: 'Questions' },
  { id: 'inquire', label: 'Inquire' },
];

/** The dark pill fixed at the top: all links from 1100px, a menu panel below that. */
export function LandingNav() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<string | null>(null);
  const [overDark, setOverDark] = useState(false);
  const header = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  // The section crossing the middle of the screen is the current one; near the
  // dark closing area the pill turns a shade lighter so its edge stays visible.
  useEffect(() => {
    const visible = new Set<string>();
    const spy = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target.id);
        else visible.delete(entry.target.id);
      }
      setCurrent(LINKS.find((link) => visible.has(link.id))?.id ?? null);
    }, { rootMargin: '-45% 0px -54% 0px' });
    for (const link of LINKS) {
      const section = document.getElementById(link.id);
      if (section) spy.observe(section);
    }

    const dark = new IntersectionObserver(([entry]) => setOverDark(entry.isIntersecting), { rootMargin: '0px 0px -92% 0px' });
    const end = document.getElementById('landing-end');
    if (end) dark.observe(end);

    return () => {
      spy.disconnect();
      dark.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    };
    const onFocus = (event: FocusEvent) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('focusin', onFocus);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('focusin', onFocus);
    };
  }, [open]);

  const links = LINKS.map((link) => (
    <li key={link.id}>
      <a href={`#${link.id}`} aria-current={current === link.id ? 'location' : undefined} onClick={() => setOpen(false)}>
        {link.label}
      </a>
    </li>
  ));

  return (
    <header ref={header} className="lp-nav landing-dark" data-over-dark={overDark}>
      <nav aria-label="Main" className="lp-nav-pill">
        <a href="#top" className="lp-label lp-wordmark" onClick={() => setOpen(false)}>Wedding RSVP</a>
        <ul className="lp-nav-links">{links}</ul>
        <Link href="/demo" className="lp-btn lp-btn-primary lp-btn-nav">View the demo</Link>
        <button
          ref={button}
          type="button"
          className="lp-nav-toggle"
          aria-expanded={open}
          aria-controls="landing-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(!open)}
        >
          <Menu aria-hidden size={24} strokeWidth={1.5} data-show={!open} />
          <X aria-hidden size={24} strokeWidth={1.5} data-show={open} />
        </button>
      </nav>
      <nav id="landing-menu" aria-label="Menu" className="lp-nav-panel" data-open={open}>
        <ul>{links}</ul>
        <Link href="/demo" className="lp-btn lp-btn-primary">View the demo</Link>
      </nav>
    </header>
  );
}
