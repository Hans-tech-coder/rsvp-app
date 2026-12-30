import { describe, expect, it } from 'vitest';
import { DEMO_PALETTES, DEMO_PALETTE_CSS } from './demoPalette';

describe('demo palette', () => {
  it('has one rule per palette and never a plain :root rule', () => {
    expect(DEMO_PALETTES.map((p) => p.id)).toEqual(['sage-cream', 'burgundy-gold', 'navy-silver']);
    for (const { id, colors } of DEMO_PALETTES) {
      expect(DEMO_PALETTE_CSS).toContain(`:root[data-demo-palette="${id}"]{--color-primary:${colors.primary};`);
    }
    expect(DEMO_PALETTE_CSS).not.toContain(':root{');
  });
});
