import { describe, expect, it } from 'vitest';
import { embedFromMapsUrl, mapEmbedUrl, shareLink } from './mapEmbed';

const venue = { location: 'Grand Hall', address: '1 Rizal Ave, Tarlac' };
const embed = (q: string) => `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=15&output=embed`;

describe('mapEmbedUrl', () => {
  it.each([
    'https://maps.google.com/maps?q=Tarlac&t=&z=15&ie=UTF8&output=embed',
    'https://www.google.com/maps/embed?pb=!1m18',
    'https://www.openstreetmap.org/export/embed.html?bbox=1,2,3,4',
  ])('keeps a link that can be framed: %s', (mapLink) => {
    expect(mapEmbedUrl({ ...venue, mapLink })).toBe(mapLink);
  });

  it('sends a share link to the lookup route with the venue as fallback', () => {
    const url = new URL(mapEmbedUrl({ ...venue, mapLink: 'https://maps.app.goo.gl/abc?g_st=ac' })!, 'https://site.test');
    expect(url.pathname).toBe('/api/map-embed');
    expect(url.searchParams.get('link')).toBe('https://maps.app.goo.gl/abc?g_st=ac');
    expect(url.searchParams.get('place')).toBe('Grand Hall, 1 Rizal Ave, Tarlac');
  });

  it('searches for the venue when the link names no place', () => {
    expect(mapEmbedUrl({ ...venue, mapLink: 'not a url' })).toBe(embed('Grand Hall, 1 Rizal Ave, Tarlac'));
    expect(mapEmbedUrl({ ...venue, mapLink: 'https://www.google.com/maps' })).toBe(embed('Grand Hall, 1 Rizal Ave, Tarlac'));
    expect(mapEmbedUrl({ mapLink: 'https://www.google.com/maps', location: ' ', address: '' })).toBeNull();
  });

  it.each(['javascript:alert(1)', 'data:text/html,<script>alert(1)</script>'])('never frames %s', (mapLink) => {
    expect(mapEmbedUrl({ ...venue, mapLink })).toBe(embed('Grand Hall, 1 Rizal Ave, Tarlac'));
    expect(mapEmbedUrl({ mapLink, location: ' ', address: '' })).toBeNull();
  });

  it('does not frame an http page of another site', () => {
    expect(mapEmbedUrl({ ...venue, mapLink: 'http://www.openstreetmap.org/export/embed.html' })).toBeNull();
  });

  it('upgrades http Google Maps links to an https embed', () => {
    expect(mapEmbedUrl({ ...venue, mapLink: 'http://maps.google.com/maps?q=Tarlac&output=embed' })).toBe(embed('Tarlac'));
    expect(mapEmbedUrl({ ...venue, mapLink: 'http://www.google.com/maps/embed?pb=!1m18' })).toBe(embed('Grand Hall, 1 Rizal Ave, Tarlac'));
    expect(mapEmbedUrl({ ...venue, mapLink: 'http://www.google.com/maps/place/Ramos' })).toBe(embed('Ramos'));
  });
});

describe('embedFromMapsUrl', () => {
  it('uses the place ID first, so the map shows the place card', () => {
    expect(embedFromMapsUrl('https://www.google.com/maps/place/Church/@15.66,120.56,15z/data=!4m7!3m6!1s0x3396cb2f1f3e70df:0x4e6dcd1325a5ad2!8m2!3d15.6621271!4d120.5815017'))
      .toBe('https://maps.google.com/maps?cid=353212411846220498&z=15&output=embed');
  });

  it('uses the pin, not the map view center', () => {
    expect(embedFromMapsUrl('https://www.google.com/maps/place/Church/@15.66,120.56,15z/data=!4m7!8m2!3d15.6621271!4d120.5815017!15sabc?entry=tts'))
      .toBe(embed('15.6621271,120.5815017'));
  });

  it('uses the place name or search without a pin', () => {
    expect(embedFromMapsUrl('https://www.google.com.ph/maps/place/Events+Place,+Ramos/data=!4m2')).toBe(embed('Events Place, Ramos'));
    expect(embedFromMapsUrl('https://www.google.com/maps/search/?api=1&query=Ramos')).toBe(embed('Ramos'));
  });

  it('refuses other hosts', () => {
    expect(embedFromMapsUrl('https://google.evil.com/maps/place/X')).toBeNull();
    expect(embedFromMapsUrl('')).toBeNull();
  });
});

describe('shareLink', () => {
  it.each(['https://maps.app.goo.gl/abc', 'https://goo.gl/maps/abc'])('accepts %s', (link) => {
    expect(shareLink(link)).not.toBeNull();
  });
  it.each([
    'http://maps.app.goo.gl/abc', 'https://maps.app.goo.gl:8443/abc', 'https://u:p@maps.app.goo.gl/abc',
    'https://maps.app.goo.gl.evil.com/abc', 'https://goo.gl/other', 'http://169.254.169.254/', '',
  ])('refuses %s', (link) => {
    expect(shareLink(link)).toBeNull();
  });
});
