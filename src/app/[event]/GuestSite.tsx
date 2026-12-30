"use client";

import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence, Variants, useReducedMotion } from 'motion/react';
import { WelcomeScreen } from '@/components/screens/WelcomeScreen';
import { OurStoryScreen } from '@/components/screens/OurStoryScreen';
import { EntourageScreen } from '@/components/screens/EntourageScreen';
import { DetailsScreen } from '@/components/screens/DetailsScreen';
import { DressCodeScreen } from '@/components/screens/DressCodeScreen';
import { GalleryScreen } from '@/components/screens/GalleryScreen';
import { FaqScreen } from '@/components/screens/FaqScreen';
import { RegistryScreen } from '@/components/screens/RegistryScreen';
import { RsvpCtaScreen } from '@/components/screens/RsvpCtaScreen';
import { RsvpScreen } from '@/components/screens/RsvpScreen';
import { EntranceScreen } from '@/components/screens/EntranceScreen';
import { CanvasMenu } from '@/components/layout/CanvasMenu';
import { LoadingScreen } from '@/components/screens/LoadingScreen';
import { WeddingCursor } from '@/components/effects/WeddingCursor';
import { useWeddingContent } from '@/contexts/WeddingContentContext';
import { getImageProps } from 'next/image';
import Link from 'next/link';
import { X } from 'lucide-react';
import { useSiteText } from '@/contexts/SiteTextContext';
import { DEMO_EVENT_ID } from '@/lib/demoPalette';
import { LOCKED_SCREEN, screenLabel, visibleScreens, type ScreenConfig, type ScreenType } from '@/lib/screens';
import { EditMarkersProvider } from '@/contexts/EditMarkersContext';

/**
 * Admin draft preview only (src/app/[event]/preview). Its presence marks the
 * screens with `data-section` / `data-field` for the visual builder;
 * `onGoto` subscribes to the builder asking to show a section.
 */
export type PreviewControl = { onGoto: (listener: (section: string) => void) => () => void };

// Longest the loader waits for fonts and the hero image (ms after navigation),
// so a slow network never traps guests on it. Content comes with the page.
const LOADER_MAX_WAIT_MS = 2500;

// Warm the cache with the same srcset/sizes the Welcome <Image fill> requests.
function preloadImage(src: string): Promise<unknown> {
  try {
    const { props } = getImageProps({ src, alt: '', fill: true });
    const img = new window.Image();
    if (props.sizes) img.sizes = props.sizes;
    if (props.srcSet) img.srcset = props.srcSet;
    img.src = props.src;
    return img.decode().catch(() => {});
  } catch {
    return Promise.resolve();
  }
}

// Saved progress is per event, so two events in one browser don't mix; the
// admin preview keeps its own, so previewing never moves the admin's live progress.
const storageKey = (eventId: string, name: string) => `event:${eventId}:${name}`;

function MainApp({ screens, preview }: { screens: ScreenConfig[]; preview?: PreviewControl }) {
  const { eventId, content } = useWeddingContent();
  const storeId = preview ? `${eventId}:preview` : eventId;
  const text = useSiteText();
  // Steps are the shown screens in the admin's order (Screens tab); the RSVP
  // form is found by type, so it stays locked wherever it sits.
  const steps = useMemo(() => visibleScreens(screens), [screens]);
  const lockedStep = steps.findIndex((s) => s.type === LOCKED_SCREEN);
  const [assetsReady, setAssetsReady] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [showEntranceScreen, setShowEntranceScreen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [highestVisitedStep, setHighestVisitedStep] = useState(0);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const reduceMotion = useReducedMotion();
  const [validatedInviteCode, setValidatedInviteCode] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    
    // Load saved state on initial client-side render
    try {
      const savedStep = localStorage.getItem(storageKey(storeId, 'currentStep'));
      const savedHighestStep = localStorage.getItem(storageKey(storeId, 'highestVisitedStep'));
      const savedUnlocked = localStorage.getItem(storageKey(storeId, 'isUnlocked'));
      const savedInviteCode = localStorage.getItem(storageKey(storeId, 'inviteCode'));
      
      // A saved step past the end (screens hidden since) resumes on the last one.
      const lastStep = steps.length - 1;
      if (savedStep !== null) {
        setCurrentStep(Math.min(parseInt(savedStep, 10) || 0, lastStep));
      }
      if (savedHighestStep !== null) {
        setHighestVisitedStep(Math.min(parseInt(savedHighestStep, 10) || 0, lastStep));
      }
      if (savedUnlocked === 'true') {
        setIsUnlocked(true);
      }
      if (savedInviteCode !== null) {
        setValidatedInviteCode(savedInviteCode);
      }
    } catch (error) {
      console.error('Error loading from localStorage:', error);
    }
    // Restores once per event; steps.length only clamps the saved step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);

  // Keep the loader up until fonts and the first screen's hero image are ready.
  const onWelcome = steps[currentStep]?.type === 'welcome';
  useEffect(() => {
    if (!mounted || assetsReady) return;
    let cancelled = false;
    const waits: Promise<unknown>[] = [document.fonts.ready];
    if (onWelcome) waits.push(preloadImage(content.welcomeScreen.backgroundImage));
    const cap = new Promise((resolve) =>
      setTimeout(resolve, Math.max(0, LOADER_MAX_WAIT_MS - performance.now()))
    );
    Promise.race([Promise.all(waits), cap]).then(() => {
      if (!cancelled) setAssetsReady(true);
    });
    return () => { cancelled = true; };
  }, [mounted, assetsReady, onWelcome, content]);

  // Save state changes to localStorage
  useEffect(() => {
    if (mounted) {
      try {
        localStorage.setItem(storageKey(storeId, 'currentStep'), currentStep.toString());
        localStorage.setItem(storageKey(storeId, 'highestVisitedStep'), highestVisitedStep.toString());
        localStorage.setItem(storageKey(storeId, 'isUnlocked'), isUnlocked.toString());
        if (validatedInviteCode) {
          localStorage.setItem(storageKey(storeId, 'inviteCode'), validatedInviteCode);
        } else {
          localStorage.removeItem(storageKey(storeId, 'inviteCode'));
        }
      } catch (error) {
        console.error('Error saving to localStorage:', error);
      }
    }
  }, [storeId, currentStep, highestVisitedStep, isUnlocked, validatedInviteCode, mounted]);

  useEffect(() => {
    if (isLightboxOpen) {
      document.body.classList.add('lightbox-open');
    } else {
      document.body.classList.remove('lightbox-open');
    }
  }, [isLightboxOpen]);

  const goToStep = (step: number) => {
    if (step === currentStep || step < 0 || step >= steps.length) return;

    if (step === lockedStep && !isUnlocked) {
      setShowEntranceScreen(true);
      return;
    }

    setCurrentStep(step);
    if (step > highestVisitedStep) {
      setHighestVisitedStep(step);
    }
  };

  // Preview: when the builder reorders or hides screens, stay on the screen
  // shown (its step number may change), or the nearest one if it was hidden.
  const shownType = useRef<ScreenType | undefined>(undefined);
  useEffect(() => {
    if (!preview) return;
    const index = steps.findIndex((s) => s.type === shownType.current);
    setCurrentStep((step) => (index >= 0 ? index : Math.min(step, steps.length - 1)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps]);
  useEffect(() => {
    shownType.current = steps[currentStep]?.type;
  }, [steps, currentStep]);

  // Preview: the builder shows a section (opens the code screen for
  // `entrance`). The RSVP form opens without a code here.
  useEffect(() => {
    if (!preview) return;
    return preview.onGoto((section) => {
      setIsMenuOpen(false);
      if (section === 'entrance') {
        setShowEntranceScreen(true);
        return;
      }
      const index = steps.findIndex((s) => s.type === section);
      if (index < 0) return;
      setShowEntranceScreen(false);
      if (index === lockedStep) setIsUnlocked(true);
      setCurrentStep(index);
      setHighestVisitedStep((highest) => Math.max(highest, index));
    });
  }, [preview, steps, lockedStep]);

  const handleStartUnlock = () => {
    setIsUnlocked(true);
    setCurrentStep(lockedStep);
    if (lockedStep > highestVisitedStep) {
      setHighestVisitedStep(lockedStep);
    }
  };

  const handleUnlock = (code: string) => {
    // The screen transition has already finished behind the overlay
    setValidatedInviteCode(code);
    setShowEntranceScreen(false);
  };

  const nextStep = () => {
    // Play audio synchronously during the first user interaction (WelcomeScreen continue button)
    if (currentStep === 0) {
      const audioEl = document.getElementById('wedding-bg-music') as HTMLAudioElement;
      if (audioEl && audioEl.paused) {
        audioEl.play().catch(e => console.log('Audio autoplay prevented:', e));
      }
    }

    goToStep(currentStep + 1);
  };

  const handleRsvpSubmitSuccess = () => {
    // Relock the RSVP section so it can't be accessed again without an invite code
    setIsUnlocked(false);
    setValidatedInviteCode(null);
  };

  // After the RSVP, guests go to the registry (to pick a gift), else one step back.
  const registryStep = steps.findIndex((s) => s.type === 'registry');
  const afterRsvpStep = registryStep >= 0 ? registryStep : lockedStep - 1;

  const renderScreen = (type: ScreenType) => {
    switch (type) {
      case 'welcome': return <WelcomeScreen onContinue={nextStep} />;
      case 'ourStory': return <OurStoryScreen onContinue={nextStep} onLightboxChange={setIsLightboxOpen} />;
      case 'entourage': return <EntourageScreen onContinue={nextStep} />;
      case 'details': return <DetailsScreen onContinue={nextStep} />;
      case 'dressCode': return <DressCodeScreen onContinue={nextStep} onLightboxChange={setIsLightboxOpen} />;
      case 'gallery': return <GalleryScreen onContinue={nextStep} onLightboxChange={setIsLightboxOpen} />;
      case 'faqs': return <FaqScreen onContinue={nextStep} />;
      case 'registry': return <RegistryScreen onContinue={nextStep} />;
      case 'rsvpCta': return <RsvpCtaScreen onContinue={nextStep} />;
      case 'rsvp': return (
        <RsvpScreen
          inviteCode={validatedInviteCode || 'dev-mode'}
          onContinue={() => goToStep(afterRsvpStep)}
          onSubmitSuccess={handleRsvpSubmitSuccess}
        />
      );
    }
  };

  const current = steps[currentStep];

  // Screen swap is a crossfade: screens are absolute inset-0, so the new one
  // starts entering on the tap and fades in on top of the old one (no blank gap).
  // Only opacity + a transform string animate, so both run on WAAPI.
  // zIndex/pointerEvents flip instantly so the exiting screen never covers or
  // catches taps meant for the new one.
  const instant = { duration: 0 };
  const pageVariants: Variants = reduceMotion
    ? {
        initial: { opacity: 0, zIndex: 1 },
        animate: {
          opacity: 1,
          zIndex: 1,
          pointerEvents: 'auto',
          transition: { duration: 0.15, ease: 'linear', zIndex: instant, pointerEvents: instant }
        },
        exit: {
          opacity: 0,
          zIndex: 0,
          pointerEvents: 'none',
          transition: { duration: 0.15, ease: 'linear', zIndex: instant, pointerEvents: instant }
        }
      }
    : {
        initial: {
          opacity: 0,
          transform: 'scale(0.97)',
          zIndex: 1
        },
        animate: {
          opacity: 1,
          transform: 'scale(1)',
          zIndex: 1,
          pointerEvents: 'auto',
          transition: {
            duration: 0.7,
            ease: [0.22, 1, 0.36, 1], // --ease-smooth-out
            zIndex: instant,
            pointerEvents: instant
          }
        },
        exit: {
          opacity: 0,
          transform: 'scale(1.02)',
          zIndex: 0,
          pointerEvents: 'none',
          transition: {
            duration: 0.45,
            ease: [0.4, 0, 1, 1], // slow in, gone by the time the new text reveals
            zIndex: instant,
            pointerEvents: instant
          }
        }
      };

  return (
    // No mode="wait": the loader fades out over <main> (crossfade, no blank gap).
    <AnimatePresence>
      {!assetsReady ? (
        <LoadingScreen key="loading" />
      ) : (
        <main key="main" className="relative w-full h-[100dvh] overflow-hidden bg-surface">
      
      {/* Global Effect removed to specific screens */}

      {mounted && (
        <>
          {/* Global Navigation Controls */}
          <AnimatePresence>
            {currentStep > 0 && !isLightboxOpen && (
              <motion.button 
                key="back-button"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                onClick={() => goToStep(currentStep - 1)} 
                aria-label="Back"
                className="absolute top-6 left-6 w-11 h-11 z-[40] rounded-full bg-surface/50 backdrop-blur-sm border border-ink/30 flex items-center justify-center text-ink hover:bg-primary hover:border-primary transition-all duration-300 active:scale-95 pointer-events-auto"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
                </svg>
              </motion.button>
            )}
          </AnimatePresence>

          {/* Hamburger Menu Button */}
          <AnimatePresence>
            {currentStep > 0 && !isLightboxOpen && (
              <motion.button 
                key="menu-button"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                onClick={() => setIsMenuOpen(true)} 
                aria-label="Menu"
                className="absolute top-6 right-6 w-11 h-11 z-[40] rounded-full bg-surface/50 backdrop-blur-sm border border-ink/30 flex items-center justify-center text-ink hover:bg-primary hover:border-primary transition-all duration-300 active:scale-95 pointer-events-auto"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path>
                </svg>
              </motion.button>
            )}
          </AnimatePresence>

          {/* The way back to the landing page. The public demo only. Not on the code screen: on short phones it would cover the button there. */}
          {eventId === DEMO_EVENT_ID && !preview && !isLightboxOpen && !showEntranceScreen && (
            <Link
              href="/"
              data-suppress-audio-autoplay="true"
              aria-label="Exit demo, back to the home page"
              className="fixed z-[40] bottom-6 left-6 h-11 px-5 rounded-full bg-surface/80 backdrop-blur-sm border border-ink/30 flex items-center gap-2 whitespace-nowrap font-body text-sm text-ink hover:bg-primary hover:border-primary transition-colors duration-300"
            >
              <X aria-hidden className="w-4 h-4" />
              Exit demo
            </Link>
          )}

          {/* Screens with Framer Motion */}
          <div className="absolute inset-0 z-10 pointer-events-none">
            {/* No mode="wait": old and new screens overlap as a crossfade. */}
            <AnimatePresence>
              {current && (
                <motion.div
                  key={`${current.type}-screen`}
                  variants={pageVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="absolute inset-0 w-full h-full pointer-events-auto"
                  data-section={preview ? current.type : undefined}
                >
                  {renderScreen(current.type)}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Navigation Menu */}
          <CanvasMenu 
            isOpen={isMenuOpen} 
            onClose={() => setIsMenuOpen(false)} 
            onNavigate={goToStep}
            labels={steps.map((s) => screenLabel(s, text.menu))}
            highestVisitedStep={highestVisitedStep}
            currentStep={currentStep}
          />

          {/* Password Lock for RSVP */}
          <AnimatePresence>
            {showEntranceScreen && (
              <motion.div
                 initial={{ opacity: 0 }}
                 animate={{ opacity: 1 }}
                 exit={{ opacity: 0, transition: { duration: 1.5, ease: "easeInOut" } }}
                 className="fixed inset-0 z-[100] bg-surface"
                 data-section={preview ? 'entrance' : undefined}
              >
                 <EntranceScreen onUnlock={handleUnlock} onStartUnlock={handleStartUnlock} />
                 
                 {/* Back button to close Entrance Screen without unlocking */}
                 <button 
                   onClick={() => setShowEntranceScreen(false)}
                   className="absolute top-6 left-6 z-[110] w-10 h-10 rounded-full bg-surface/50 backdrop-blur-sm border border-ink/30 flex items-center justify-center text-ink hover:text-primary hover:border-primary transition-all duration-300"
                 >
                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
                   </svg>
                 </button>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
        </main>
      )}
    </AnimatePresence>
  );
}

/** The guest site; src/app/[event]/EventSite.tsx wraps it in the event's content. */
export function GuestSite({ screens, preview }: { screens: ScreenConfig[]; preview?: PreviewControl }) {
  return (
    <EditMarkersProvider value={!!preview}>
      <MainApp screens={screens} preview={preview} />
      <WeddingCursor />
    </EditMarkersProvider>
  );
}
