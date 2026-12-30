"use client";

import { useLayoutEffect } from 'react';
import { applyDemoPalette, DEMO_PALETTE_CSS, DEMO_PALETTE_SCRIPT } from '@/lib/demoPalette';

/**
 * The public demo in the palette picked on the landing page. The page is
 * cached for everyone, so the choice is applied in the browser: by the script
 * on a full load (no flash of the demo's own colors), by the effect when the
 * visitor comes from the landing page without one (scripts don't run then;
 * `text/plain` keeps React from warning about it).
 */
export function DemoPalette() {
  useLayoutEffect(applyDemoPalette, []);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: DEMO_PALETTE_CSS }} />
      <script
        type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: DEMO_PALETTE_SCRIPT }}
      />
    </>
  );
}
