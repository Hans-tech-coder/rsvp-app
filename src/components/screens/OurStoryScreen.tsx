"use client";

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play } from 'lucide-react';
import { EmbeddedFooter } from '@/components/layout/EmbeddedFooter';
import { RevealImage } from '@/components/ui/RevealImage';
import { useWeddingContent } from '@/contexts/WeddingContentContext';
import { useFieldMarker } from '@/contexts/EditMarkersContext';
import { useSiteText } from '@/contexts/SiteTextContext';
import { TextsReveal } from '@/components/ui/TextsReveal';
import { ScrollContainerProvider, ScrollReveal, Parallax } from '@/components/ui/ScrollMotion';

interface OurStoryScreenProps {
  onContinue: () => void;
  onLightboxChange?: (isOpen: boolean) => void;
}

export function OurStoryScreen({ onContinue, onLightboxChange }: OurStoryScreenProps) {
  const { content } = useWeddingContent();
  const field = useFieldMarker();
  const text = useSiteText();
  const [activeVideo, setActiveVideo] = useState<{link: string, coverImage: string} | null>(null);
  const [wasMusicPlaying, setWasMusicPlaying] = useState(false);
  const scrollRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (activeVideo) {
      document.body.classList.add('video-modal-open');
    } else {
      document.body.classList.remove('video-modal-open');
    }
    return () => {
      document.body.classList.remove('video-modal-open');
    };
  }, [activeVideo]);

  const openVideo = (link: string, coverImage: string) => {
    const audioEl = document.getElementById('wedding-bg-music') as HTMLAudioElement;
    if (audioEl && !audioEl.paused) {
      setWasMusicPlaying(true);
      audioEl.pause();
    } else {
      setWasMusicPlaying(false);
    }
    setActiveVideo({ link, coverImage });
    if (onLightboxChange) {
      onLightboxChange(true);
    }
  };

  const closeVideo = () => {
    setActiveVideo(null);
    if (onLightboxChange) {
      onLightboxChange(false);
    }
    if (wasMusicPlaying) {
      const audioEl = document.getElementById('wedding-bg-music') as HTMLAudioElement;
      if (audioEl) {
        audioEl.play().catch(console.error);
      }
    }
  };
  const timelineItems = content.ourStory.items;

  return (
    <section ref={scrollRef} className="py-24 px-4 absolute inset-0 w-full h-full overflow-y-auto overflow-x-hidden flex flex-col justify-between">
      <ScrollContainerProvider containerRef={scrollRef}>
      <div className="fixed inset-0 z-0 bg-gradient-to-b from-surface via-primary-deep to-surface pointer-events-none"></div>
      
      <div className="max-w-5xl mx-auto relative z-10 w-full">
        <TextsReveal className="text-center mb-20 flex flex-col items-center">
          <span {...field('subtitle')} className="text-sm font-elegant italic text-accent-light/80 tracking-widest block mb-4">{content.ourStory.subtitle}</span>
          <h2 {...field('title')} className="text-4xl md:text-6xl lg:text-7xl font-heading text-ink font-light tracking-widest drop-shadow-md">{content.ourStory.title}</h2>
          <div className="w-20 h-[1px] bg-gradient-to-r from-transparent via-accent/50 to-transparent mx-auto mt-6"></div>
          <p {...field('description')} className="text-base font-elegant italic text-accent-light/70 mt-3 max-w-md mx-auto">{content.ourStory.description}</p>
        </TextsReveal>

        <div className="relative border-l border-accent/20 ml-4 md:border-l-0 md:ml-0 md:flex md:flex-col md:items-center">
          <div className="hidden md:block absolute left-1/2 transform -translate-x-1/2 h-full w-[1px] bg-accent/10"></div>

          {timelineItems.map((item, index) => {
            const image = (
              <RevealImage
                src={item.image}
                alt={item.title}
                className="w-full h-full object-cover object-[center_25%]"
                // The zoom sits on the wrapper: the image's own transition is its fade-in (.t-skel-content)
                wrapperClassName="absolute inset-0 w-full h-full transition-transform duration-700 ease-out group-hover:scale-105"
                sizes="(min-width: 768px) 440px, calc(100vw - 112px)"
              />
            );
            return (
            <ScrollReveal
              key={index}
              className={`relative mb-16 md:mb-24 w-full md:w-1/2 pl-8 ${index % 2 === 0 ? 'md:pl-0 md:pr-16 md:mr-auto' : 'md:pl-16 md:ml-auto'}`}
            >
              <div className={`absolute -left-4 ${index % 2 === 0 ? 'md:left-auto md:-right-4' : 'md:-left-4'} top-0 w-8 h-8 rounded-full bg-surface border border-accent/40 flex items-center justify-center z-10`}>
                <div className="w-2.5 h-2.5 rounded-full bg-accent"></div>
              </div>
              <div className="bg-surface/40 p-6 md:p-8 rounded-lg shadow-sm border border-accent/10 hover:shadow-lg hover:border-accent/30 transition-all duration-500">
                <span className="text-xs uppercase tracking-widest text-accent/70 font-semibold block mb-1">{item.date}</span>
                <h3 className="text-2xl font-heading text-ink font-light mb-3">{item.title}</h3>
                {/* The photo is optional (a program or agenda entry may have none) */}
                {item.image && (
                <div className="relative w-full h-64 md:h-72 mb-6 rounded-xl overflow-hidden group shadow-lg">
                  {/* Every other photo drifts, so at most one parallax layer is in view. */}
                  {index % 2 === 0 ? <Parallax className="absolute inset-x-0 -inset-y-6">{image}</Parallax> : image}
                  {/* Cinematic gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-surface/80 via-transparent to-surface/20 opacity-80 group-hover:opacity-40 transition-opacity duration-500" />
                  <div className="absolute inset-0 ring-1 ring-inset ring-accent/20 rounded-xl" />
                </div>
                )}
                <p className="text-sm font-elegant text-ink leading-relaxed">{item.description}</p>
                {item.videoLink && (
                  <button
                    onClick={() => openVideo(item.videoLink!, item.image)}
                    data-suppress-audio-autoplay="true"
                    className="mt-6 flex items-center justify-center gap-2 px-6 py-2.5 bg-accent/10 hover:bg-accent/20 border border-accent/30 rounded-full transition-all duration-300 group/btn w-fit"
                  >
                    <Play className="w-4 h-4 text-accent group-hover/btn:scale-110 transition-transform duration-300" fill="currentColor" />
                    <span className="text-xs uppercase tracking-widest text-accent font-medium">{text.ourStory.watchVideo}</span>
                  </button>
                )}
              </div>
            </ScrollReveal>
            );
          })}
        </div>
      </div>

      <ScrollReveal delay={0.2}>
        <div className="w-full flex justify-center mt-8 md:mt-12 relative z-20">
          <button onClick={onContinue} aria-label={text.common.continue} className="group flex flex-col items-center justify-center space-y-3 cursor-pointer focus:outline-none transition-transform hover:-translate-y-1 active:scale-95 mt-4">
            <span className="text-[10px] uppercase tracking-[0.3em] text-ink/70 font-medium group-hover:text-accent transition-colors duration-300">{text.common.continue}</span>
            <div className="w-10 h-10 rounded-full border border-ink/30 flex items-center justify-center transition-all duration-300 group-hover:bg-accent/10 group-hover:border-accent">
              <svg className="w-4 h-4 text-ink/70 transition-transform duration-300 group-hover:text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 14l-7 7m0 0l-7-7m7 7V3"></path></svg>
            </div>
          </button>
        </div>
      </ScrollReveal>

      <EmbeddedFooter />

      <AnimatePresence>
        {activeVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-md p-4 touch-none"
            onClick={closeVideo}
          >
            <button
              onClick={closeVideo}
              className="fixed top-4 right-4 md:top-6 md:right-6 text-ink/70 hover:text-ink transition-colors z-[110] bg-black/50 hover:bg-black/70 p-3 rounded-full backdrop-blur-sm"
              aria-label="Close"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              data-suppress-audio-autoplay="true"
              className="relative w-full max-w-4xl h-[85vh] rounded-xl overflow-hidden bg-black ring-1 ring-accent/20 shadow-2xl flex items-center justify-center"
            >
              {/* Blurred background image behind the video */}
              <div 
                className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-40 blur-xl scale-110"
                style={{ backgroundImage: `url(${activeVideo.coverImage})` }}
              />
              <div className="absolute inset-0 z-0 bg-black/60" /> {/* Darken the blur to match cinematic theme */}

              <div className="relative z-10 w-full h-full">
                {(activeVideo.link.includes('youtube.com') || activeVideo.link.includes('youtu.be') || activeVideo.link.includes('vimeo.com')) ? (
                  <iframe
                    src={
                      activeVideo.link.includes('vimeo.com') 
                        ? `${activeVideo.link.replace('vimeo.com/', 'player.vimeo.com/video/').split('?')[0]}?transparent=0&badge=0&autopause=0&player_id=0`
                        : activeVideo.link.includes('watch?v=') 
                          ? activeVideo.link.replace('watch?v=', 'embed/') 
                          : activeVideo.link.includes('youtu.be/') 
                            ? activeVideo.link.replace('youtu.be/', 'youtube.com/embed/') 
                            : activeVideo.link
                    }
                    className="w-full h-full"
                    allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media"
                    style={{ backgroundColor: '#000000' }}
                    allowFullScreen
                  />
                ) : (
                  <video
                    src={activeVideo.link}
                    controls
                    autoPlay
                    className="w-full h-full object-contain"
                  />
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </ScrollContainerProvider>
    </section>
  );
}
