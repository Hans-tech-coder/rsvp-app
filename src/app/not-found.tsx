import type { Metadata } from 'next';
import { NotFoundScreen } from '@/components/screens/NotFoundScreen';

// Any unknown URL, including an event that doesn't exist. Neutral on purpose:
// a visitor of the public site can land here, and Next sends this UI with
// every page, so it must not name, show or read any real event.

export const metadata: Metadata = {
  title: 'Page not found | Wedding RSVP',
  description: "This page doesn't exist or has moved.",
};

export default function NotFound() {
  return <NotFoundScreen />;
}
