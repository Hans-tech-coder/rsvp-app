"use client";

import { useEffect } from 'react';
import { installReveals } from './reveals';

/**
 * The landing page's only page-wide script: scroll reveals, and moving focus to
 * a section's heading when an in-page link is followed (the scroll is native).
 */
export function LandingBehavior() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.landing');
    if (!root) return;
    const uninstall = installReveals(root);

    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const heading = document.getElementById(link.hash.slice(1))?.querySelector<HTMLElement>('h1, h2');
      // The browser clears focus while it follows the link, so wait for that.
      setTimeout(() => heading?.focus({ preventScroll: true }));
    };
    root.addEventListener('click', onClick);

    return () => {
      uninstall();
      root.removeEventListener('click', onClick);
    };
  }, []);

  return null;
}
