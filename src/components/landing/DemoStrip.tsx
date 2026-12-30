"use client";

import { useLayoutEffect, useRef } from 'react';
import Image from 'next/image';

const SCREENS = [
  { src: '/landing/demo-dress-code.webp', alt: 'Demo dress code with five wedding color swatches' },
  { src: '/landing/demo-story.webp', alt: 'Demo story page titled The Chapters of Us, with its first story and photo' },
  { src: '/landing/demo-welcome.webp', alt: 'Demo welcome page for Miguel and Isabel with a countdown and Tagaytay City' },
  { src: '/landing/demo-details.webp', alt: 'Demo ceremony details with a venue photo, 3:00 PM and a sample address' },
  { src: '/landing/demo-gallery.webp', alt: 'Demo photo gallery with two rows of wedding details' },
];

/**
 * Real demo screens in a native, snapping horizontal scroller. It starts on
 * Welcome in the middle (two full screens, Our Story and Welcome, at tablet width).
 */
export function DemoStrip() {
  const strip = useRef<HTMLUListElement>(null);

  useLayoutEffect(() => {
    const element = strip.current;
    if (!element) return;
    const medium = matchMedia('(min-width: 768px) and (max-width: 1099px)');
    const place = () => {
      const [, story, welcome] = Array.from(element.children) as HTMLElement[];
      const center = medium.matches
        ? (story.offsetLeft + welcome.offsetLeft + welcome.offsetWidth) / 2
        : welcome.offsetLeft + welcome.offsetWidth / 2;
      element.scrollLeft = center - element.clientWidth / 2;
    };
    place();

    // A resize can lose the position; put it back until the visitor moves the strip.
    const stop = () => removeEventListener('resize', place);
    const moves = ['pointerdown', 'wheel', 'keydown'] as const;
    addEventListener('resize', place);
    for (const type of moves) element.addEventListener(type, stop, { passive: true });
    return () => {
      stop();
      for (const type of moves) element.removeEventListener(type, stop);
    };
  }, []);

  return (
    <ul ref={strip} className="lp-strip" tabIndex={0} aria-label="Screens from the sample wedding" data-reveal-group>
      {SCREENS.map((screen) => (
        <li key={screen.src} className="lp-media">
          <Image src={screen.src} alt={screen.alt} width={1200} height={1500} sizes="(min-width: 1100px) 420px, (min-width: 768px) 42vw, 68vw" data-reveal="frame" />
        </li>
      ))}
    </ul>
  );
}
