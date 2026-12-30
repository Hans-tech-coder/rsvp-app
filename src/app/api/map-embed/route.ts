import { embedFromMapsUrl, searchEmbed, shareLink } from '@/lib/mapEmbed';

/**
 * Venue map window: looks up where a Google Maps share link points and redirects
 * to the embed of that pin, or of the venue's name and address if that fails.
 * Fetches share links only, and only ever redirects to a Google Maps embed.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const link = shareLink(searchParams.get('link') ?? '');
  if (!link) return new Response('Link not allowed', { status: 400 });

  let target: string | null = null;
  try {
    // manual: read where it points, never follow it
    const response = await fetch(link, { redirect: 'manual', signal: AbortSignal.timeout(5000) });
    response.body?.cancel().catch(() => {});
    target = embedFromMapsUrl(response.headers.get('location') ?? '');
  } catch (error) {
    console.error('Map share link lookup failed:', error, link.href);
  }

  const found = target !== null;
  target ??= searchEmbed(searchParams.get('place'));
  if (!target) return new Response('Map not available', { status: 404 });

  return new Response(null, {
    status: 302,
    headers: {
      Location: target,
      // A share link always points to the same place; a failed lookup should be retried
      'Cache-Control': found ? 'public, max-age=3600, s-maxage=86400' : 'no-store',
    },
  });
}
