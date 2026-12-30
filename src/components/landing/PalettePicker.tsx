"use client";

import { useEffect, useRef, type CSSProperties } from 'react';
import { Check } from 'lucide-react';
import { DEMO_PALETTES, readDemoPalette, saveDemoPalette } from '@/lib/demoPalette';
import { THEME_COLOR_INFO, type ThemeColorKey } from '@/lib/theme';

const SWATCHES: ThemeColorKey[] = ['primary', 'accent', 'surface', 'ink'];

/**
 * Three real palettes as one radio group. The state is the native radio
 * buttons' own (landing.css reads :checked); the choice is remembered in this
 * browser and the demo opens in it (components/DemoPalette.tsx).
 */
export function PalettePicker() {
  const group = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const radios = [...group.current!.querySelectorAll('input')];
    const checked = radios.find((radio) => radio.checked);
    // Picked before this script ran: that choice wins over the saved one.
    if (checked && !checked.defaultChecked) {
      saveDemoPalette(checked.value);
      return;
    }
    const saved = radios.find((radio) => radio.value === readDemoPalette());
    if (saved) saved.checked = true;
  }, []);

  return (
    <div ref={group} className="lp-palettes" role="radiogroup" aria-label="Palette preview">
      {DEMO_PALETTES.map((preset) => {
        const { id } = preset;
        return (
          <label key={id} className="lp-palette">
            <span className="lp-palette-body">
              <span
                className="lp-palette-invite"
                style={{ '--preset-main': preset.colors.primary, '--preset-names': preset.colors.accentLight, '--preset-text': preset.colors.ink } as CSSProperties}
              >
                <span className="lp-palette-names">Miguel &amp; Isabel</span>
                <span className="lp-small">December 18, 2027, Tagaytay City</span>
              </span>
              <span className="lp-palette-info">
                <span className="lp-palette-title">
                  <span className="lp-h3">{preset.name}</span>
                  <span className="lp-label lp-palette-mark"><Check aria-hidden size={16} strokeWidth={2} />Selected</span>
                </span>
                <span className="lp-swatches">
                  {SWATCHES.map((key) => (
                    <span key={key}>
                      <span className="lp-swatch" style={{ background: preset.colors[key] }} />
                      {THEME_COLOR_INFO[key].label}
                    </span>
                  ))}
                </span>
              </span>
            </span>
            <span className="lp-palette-control">
              <input type="radio" name="palette" value={id} defaultChecked={id === 'burgundy-gold'} aria-label={preset.name} onChange={() => saveDemoPalette(id)} />
              <span className="lp-btn lp-palette-button" aria-hidden>
                <span className="lp-palette-off">Select</span>
                <span className="lp-palette-on"><Check size={20} strokeWidth={1.5} />Selected</span>
                <span className="lp-palette-name">{preset.name}<Check size={16} strokeWidth={2} /></span>
              </span>
            </span>
          </label>
        );
      })}
    </div>
  );
}
