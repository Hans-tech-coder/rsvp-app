// Venue map window (DetailsScreen). Google only lets its embed URLs be framed,
// so any other Google Maps link an admin pastes is turned into one.

const GOOGLE_HOST = /^((www|maps)\.)?google\.(com?\.)?[a-z]{2,3}$/;

type VenuePlace = { location: string; address: string };

function parse(link: string): URL | null {
  try {
    return new URL(link.trim());
  } catch {
    return null;
  }
}

const embed = (query: string) => `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`;

const placeText = ({ location, address }: VenuePlace) =>
  [location, address].map((s) => s.trim()).filter(Boolean).join(', ');

/** A short share link (maps.app.goo.gl/…, goo.gl/maps/…): the only URLs /api/map-embed fetches. */
export function shareLink(link: string): URL | null {
  const url = parse(link);
  if (!url || url.protocol !== 'https:' || url.port || url.username || url.password) return null;
  const short = url.hostname === 'maps.app.goo.gl' || (url.hostname === 'goo.gl' && url.pathname.startsWith('/maps/'));
  return short ? url : null;
}

/** Embed of a full Google Maps URL: the place itself, else its pin, else its name or search. null: it names no place. */
export function embedFromMapsUrl(link: string): string | null {
  const url = parse(link);
  if (!url || !GOOGLE_HOST.test(url.hostname)) return null;
  // !1s0x…:0x… is the place's ID; its second half is the cid. Only a place (not
  // bare coordinates) gets Google's card with the name, address and directions.
  const cid = url.pathname.match(/!1s0x[0-9a-f]+:(0x[0-9a-f]+)/i)?.[1];
  if (cid && BigInt(cid) > 0) return `https://maps.google.com/maps?cid=${BigInt(cid)}&z=15&output=embed`;
  // !3d/!4d is the pin; the /@lat,lng part is only where the map view was centered
  const pin = url.pathname.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (pin) return embed(`${pin[1]},${pin[2]}`);
  const name = url.pathname.match(/^\/maps\/(?:place|search)\/([^/@]+)/)?.[1];
  if (name) {
    try {
      return embed(decodeURIComponent(name.replace(/\+/g, ' ')));
    } catch {
      return null;
    }
  }
  const query = url.searchParams.get('query') || url.searchParams.get('q');
  return query ? embed(query) : null;
}

/** Embed searching for a place by text. null: no text. */
export function searchEmbed(text: string | null): string | null {
  return text?.trim() ? embed(text.trim()) : null;
}

/** The URL the map window frames. null: the link cannot be framed, open it in a new tab. */
export function mapEmbedUrl(venue: VenuePlace & { mapLink: string }): string | null {
  const link = venue.mapLink.trim();
  const place = placeText(venue);
  // A short link hides its pin: the route looks it up, then redirects to the embed
  if (shareLink(link)) return `/api/map-embed?${new URLSearchParams({ link, place })}`;
  const url = parse(link);
  const https = url?.protocol === 'https:';
  // javascript: and data: links parse too, and would run in the frame
  if (!url || (!https && url.protocol !== 'http:')) return searchEmbed(place);
  // Browsers block an http page inside the https site
  if (!GOOGLE_HOST.test(url.hostname)) return https ? link : null;
  if (https && (url.searchParams.get('output') === 'embed' || url.pathname.startsWith('/maps/embed'))) return link;
  return embedFromMapsUrl(link) ?? searchEmbed(place);
}
