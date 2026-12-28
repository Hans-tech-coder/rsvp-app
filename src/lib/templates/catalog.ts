// Relative imports: vitest has no '@/' alias
import type { ScreenConfig } from '../screens';

// The wedding template (F12): what the New Event wizard (src/app/admin/new)
// offers and how a new event starts. This file is the light part, safe for
// the browser: the cover photo, the wizard's name fields, palettes, fonts and
// screens. The starting texts live in ./wedding.ts and are put together by
// ./index.ts (server).
// Sample photos: public/templates (CC0 / public domain, list in CREDITS.md).

/** One name the wizard asks for; it becomes `global.hosts[i]`. */
export type HostField = { role: string; label: string; placeholder: string };

const on = (type: ScreenConfig['type']): ScreenConfig => ({ type, enabled: true, label: '' });

export const WEDDING_TEMPLATE: {
  /** The wizard's preview photo; also the welcome background. */
  cover: string;
  /** Example event name in the wizard. */
  namePlaceholder: string;
  /** The names on the cover. */
  hostFields: HostField[];
  /** Theme presets (src/lib/theme.ts) offered; the first is the default. */
  palettes: string[];
  /** Font pairing (src/lib/fonts.ts). */
  fontPairing: string;
  /** The `content/screens` doc the event starts with. */
  screens: ScreenConfig[];
  /** Minutes after the start time of each venue in `details.venues` (same order). */
  venueOffsets: number[];
} = {
  cover: '/templates/wedding-bouquet.webp',
  namePlaceholder: 'e.g. Juan & Maria’s Wedding',
  hostFields: [
    { role: 'Groom', label: 'Groom’s name', placeholder: 'e.g. Juan' },
    { role: 'Bride', label: 'Bride’s name', placeholder: 'e.g. Maria' },
  ],
  palettes: ['burgundy-gold', 'sage-cream', 'blush-rose-gold', 'navy-silver', 'emerald-gold', 'black-gold'],
  fontPairing: 'classic',
  screens: [
    on('welcome'), on('ourStory'), on('entourage'), on('details'), on('dressCode'),
    on('gallery'), on('faqs'), on('registry'), on('rsvpCta'), on('rsvp'),
  ],
  venueOffsets: [0, 210],
};
