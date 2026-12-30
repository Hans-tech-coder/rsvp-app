"use client";

import Link from 'next/link';
import { motion, Variants, useReducedMotion } from 'motion/react';
import { WeddingCursor } from '@/components/effects/WeddingCursor';
import { FallingPetals } from '@/components/effects/FallingPetals';

// Rendered by src/app/not-found.tsx for every unknown URL, in the default
// theme (globals.css). This file is in every page's payload and JavaScript, so
// it carries no event's name, logo, photo, date or music and fetches nothing.

/** The home page's dusk table (a generated photo), seen through the numerals. */
const NUMERAL_PHOTO = '/landing/link-preview.jpg';

export function NotFoundScreen() {
  const reduceMotion = useReducedMotion();

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.09, delayChildren: 0.15 },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 24 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: reduceMotion ? 0.3 : 1, ease: [0.22, 1, 0.36, 1] },
    },
  };

  const numeralVariants: Variants = {
    hidden: { opacity: 0, scale: reduceMotion ? 1 : 1.06 },
    show: {
      opacity: 1,
      scale: 1,
      transition: { duration: reduceMotion ? 0.3 : 1.6, ease: [0.22, 1, 0.36, 1] },
    },
  };

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-surface text-ink">
      {/* Same burgundy backdrop as the inner guest screens (Our Story, Details, …) */}
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-surface via-primary-deep to-surface pointer-events-none"></div>
      {/* Behind the text, so the petals never cover what guests read */}
      <div className="absolute inset-0 z-[5]">
        <FallingPetals />
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="relative z-10 h-full w-full overflow-y-auto overflow-x-hidden no-scrollbar"
      >
        <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col items-center px-6 pt-8 pb-28 text-center sm:pb-16">
          <motion.div variants={itemVariants}>
            <Link
              href="/"
              className="flex min-h-11 items-center text-[13px] font-medium uppercase tracking-[0.12em] transition-opacity duration-300 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            >
              Wedding RSVP
            </Link>
          </motion.div>

          <div className="flex flex-1 flex-col items-center justify-center py-10">
            {/* The photo shows through the numerals, screen-blended over gold
                ones so its dark parts still read as gold
                (background-blend-mode is ignored with background-clip: text). */}
            <motion.div
              variants={numeralVariants}
              aria-hidden="true"
              className="relative isolate font-heading font-bold leading-[0.85] tracking-[-0.03em] text-[clamp(7.5rem,38vw,15rem)] select-none"
            >
              <span className="block text-accent-dark">404</span>
              <span
                className="absolute inset-0 block bg-cover bg-center bg-clip-text text-transparent mix-blend-screen"
                style={{ backgroundImage: `url(${NUMERAL_PHOTO})` }}
              >
                404
              </span>
            </motion.div>

            <motion.h1
              variants={itemVariants}
              className="mt-6 max-w-[18ch] text-balance font-heading text-[1.75rem] leading-[1.15] tracking-[0.02em] sm:max-w-none sm:text-4xl md:text-5xl"
            >
              <span className="sr-only">Error 404. </span>Page not found
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="mt-5 max-w-[34ch] text-balance font-elegant text-xl italic leading-snug text-ink/90 sm:text-2xl"
            >
              This page doesn&apos;t exist or has moved.
            </motion.p>

            <motion.div variants={itemVariants} className="mt-10 flex flex-col items-center">
              <Link
                href="/"
                className="px-8 py-4 bg-primary border border-accent/30 text-accent-light hover:bg-primary/80 hover:border-accent hover:text-ink text-[13px] tracking-[0.25em] font-medium uppercase transition-all duration-500 rounded-sm shadow-lg active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
              >
                Back to the home page
              </Link>
            </motion.div>
          </div>
        </div>
      </motion.div>

      <WeddingCursor />
    </main>
  );
}
