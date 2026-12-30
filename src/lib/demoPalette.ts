// The palette a visitor picks on the landing page ("Make it yours."), shown on
// the public demo in that browser only. Nothing is saved to Firestore, and
// only /demo carries the rules below, so no other event can change color.

import { THEME_PRESETS, themeDeclarations } from './theme';

export const DEMO_EVENT_ID = 'demo';

/** The presets offered on the landing page, in its order. */
export const DEMO_PALETTES = ['sage-cream', 'burgundy-gold', 'navy-silver'].map(
  (id) => THEME_PRESETS.find((preset) => preset.id === id)!
);

const STORAGE_KEY = 'demo-palette';
const ATTRIBUTE = 'data-demo-palette';

/** Colors only, one rule per palette; more specific than ThemeStyle's `:root`, so it wins once the attribute is set. */
export const DEMO_PALETTE_CSS = DEMO_PALETTES
  .map(({ id, colors }) => `:root[${ATTRIBUTE}="${id}"]{${themeDeclarations(colors)}}`)
  .join('');

/** Sets the attribute while the page is parsed, before the first paint. An unknown value matches no rule. */
export const DEMO_PALETTE_SCRIPT =
  `try{var p=localStorage.getItem('${STORAGE_KEY}');if(p)document.documentElement.setAttribute('${ATTRIBUTE}',p)}catch(e){}`;

/** The saved palette id, or null (none, unknown, or storage is blocked). */
export function readDemoPalette(): string | null {
  try {
    const id = localStorage.getItem(STORAGE_KEY);
    return DEMO_PALETTES.some((preset) => preset.id === id) ? id : null;
  } catch {
    return null;
  }
}

export function saveDemoPalette(id: string) {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Storage is blocked: the demo keeps its own colors.
  }
}

/** Shows the saved palette on this page; returns the undo. */
export function applyDemoPalette(): () => void {
  const id = readDemoPalette();
  if (id) document.documentElement.setAttribute(ATTRIBUTE, id);
  else document.documentElement.removeAttribute(ATTRIBUTE);
  return () => document.documentElement.removeAttribute(ATTRIBUTE);
}
