import type { Metadata } from 'next';
import { LandingPage } from '@/components/landing/LandingPage';

// The public home page. It shows only the made-up wedding at /demo: nothing
// here may name or link to a real event (src/components/landing/LandingPage.tsx).

const title = 'Wedding RSVP | A wedding website with RSVP built in';
const description = 'Share your wedding details, collect replies with personal invite codes and keep a gift list on one website. Try the full demo with a made-up couple.';
const image = { url: '/landing/link-preview.jpg', width: 1200, height: 630, alt: 'Candlelit wedding table at dusk' };

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, url: '/', type: 'website', siteName: 'Wedding RSVP', images: [image] },
  twitter: { card: 'summary_large_image', title, description, images: [image] },
};

export default function Home() {
  return <LandingPage />;
}
