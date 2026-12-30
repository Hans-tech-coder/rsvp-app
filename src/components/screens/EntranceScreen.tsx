"use client";

import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import Image from 'next/image';
import { InkRevealCanvas } from '@/components/ui/InkRevealCanvas';
import { useWeddingContent } from '@/contexts/WeddingContentContext';
import { useSiteText } from '@/contexts/SiteTextContext';
import { hostNames, joinNames } from '@/lib/genericContent';

import { verifyInviteCode } from '@/app/actions/rsvp';
import { Loader2 } from 'lucide-react';

interface EntranceScreenProps {
  onUnlock: (code: string) => void;
  onStartUnlock?: () => void;
}

export function EntranceScreen({ onUnlock, onStartUnlock }: EntranceScreenProps) {
  const [error, setError] = useState<string | null>(null);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  
  const { content, eventId } = useWeddingContent();
  // Only the public demo has one (scripts/seed-demo-event.mjs): filled in and readable, so visitors can walk in.
  const { demoCode = '' } = content.entranceScreen as { demoCode?: string };
  const [password, setPassword] = useState(demoCode);
  const inputRef = useRef<HTMLInputElement>(null);
  const text = useSiteText();
  const logoUrl = content.global.logo;
  const [particles, setParticles] = useState<{ id: number; left: string; delay: string; duration: string; size: string }[]>([]);

  useEffect(() => {
    // Generate random particles
    const newParticles = Array.from({ length: 20 }).map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}vw`,
      delay: `${Math.random() * 10}s`,
      duration: `${Math.random() * 10 + 10}s`,
      size: `${Math.random() * 4 + 1}px`
    }));
    setParticles(newParticles);
  }, []);

  const handleUnlock = async () => {
    if (isValidating) return;

    const inputCode = password.trim().toUpperCase();
    if (!inputCode) {
      setError(text.entrance.errors.empty);
      inputRef.current?.focus();
      return;
    }

    setIsValidating(true);
    setError(null);

    // Verify against database
    const res = await verifyInviteCode(eventId, inputCode);
    
    setIsValidating(false);

    if (res.valid) {
      setIsUnlocking(true);
      if (onStartUnlock) onStartUnlock();
      setTimeout(() => {
        onUnlock(inputCode);
      }, 3000);
    } else {
      setError(text.entrance.errors[res.code ?? 'failed']);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleUnlock();
    }
  };

  return (
    <section className="fixed inset-0 z-50 flex items-center justify-center bg-surface overflow-hidden">
      <motion.div 
        initial={{ scale: 1.05, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 3, ease: "easeOut" }}
        className="absolute inset-0"
      >
        <Image 
          src={content.entranceScreen.backgroundImage}
          alt="Wedding Entrance Background"
          fill
          priority
          className="object-cover object-center"
        />
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-t from-surface/80 via-surface/30 to-transparent z-0"></div>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes float-up {
            0% { transform: translateY(100vh) scale(0); opacity: 0; }
            50% { opacity: 0.4; }
            100% { transform: translateY(-10vh) scale(1); opacity: 0; }
        }
        .animate-pulse-slow { animation: pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
        .shimmer-sweep {
            position: absolute;
            top: 0;
            left: -150%;
            width: 150%;
            height: 100%;
            background: linear-gradient(to right, transparent 0%, color-mix(in srgb, var(--color-ink) 2%, transparent) 40%, color-mix(in srgb, var(--color-ink) 10%, transparent) 50%, color-mix(in srgb, var(--color-ink) 2%, transparent) 60%, transparent 100%);
            transform: skewX(-30deg);
        }
        :where(.t-mouse) .group:hover .shimmer-sweep {
            animation: sweep 4s cubic-bezier(0.25, 0.1, 0.25, 1) infinite;
        }
        @keyframes sweep {
            0% { left: -150%; }
            60% { left: 150%; }
            100% { left: 150%; }
        }
      `}} />

      {particles.map((p) => (
        <div 
          key={p.id}
          className="absolute rounded-full bg-ink opacity-30 pointer-events-none"
          style={{
            width: p.size,
            height: p.size,
            left: p.left,
            animation: `float-up ${p.duration} linear infinite`,
            animationDelay: p.delay
          }}
        />
      ))}

      <InkRevealCanvas />

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 0.5 }}
        className="relative z-20 w-[95%] max-w-lg p-10 md:p-14 bg-surface/80 backdrop-blur-xl rounded-2xl border-t border-l border-ink/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-500 hover:shadow-[0_20px_60px_color-mix(in_srgb,var(--color-primary)_15%,transparent)] group"
      >
        <div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none">
          <div className="shimmer-sweep opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>
        </div>

        <div className="mb-10 flex justify-center relative">
          <div className="absolute inset-0 bg-gradient-to-b from-accent/20 via-primary/30 to-transparent blur-[40px] rounded-full animate-pulse-slow"></div>
          <div className="w-36 h-36 flex items-center justify-center animate-float relative z-10">
            <img 
              src={logoUrl} 
              alt={`${joinNames(hostNames(content.global.hosts))} Logo`} 
              width={144} 
              height={144} 
              className="w-full h-full object-contain transition-all duration-700 hover:scale-105"
              style={{ 
                filter: 'drop-shadow(0px 20px 30px rgba(0,0,0,0.8)) drop-shadow(0px 0px 25px color-mix(in srgb, var(--color-accent) 60%, transparent)) drop-shadow(-1px -1px 3px rgba(255,255,255,0.4)) drop-shadow(2px 2px 4px rgba(0,0,0,0.9))'
              }}
            />
          </div>
        </div>

        <div className="text-center">
          <span className="inline-block text-[10px] uppercase tracking-[0.4em] text-accent font-medium mb-3 border-b border-accent/30 pb-1">{text.entrance.eyebrow}</span>
          <h1 className="text-4xl md:text-5xl font-heading text-accent-light font-light tracking-widest mb-4 drop-shadow-md">{joinNames(hostNames(content.global.hosts))}</h1>
          <p className="text-sm font-elegant text-ink/90 italic tracking-widest mb-10 flex items-center justify-center gap-2">
            <span className="w-8 h-[1px] bg-gradient-to-r from-transparent to-accent/50"></span>
            {new Date(content.global.targetDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} • {content.global.venueShort}
            <span className="w-8 h-[1px] bg-gradient-to-l from-transparent to-accent/50"></span>
          </p>
        </div>

        <div className="max-w-xs mx-auto relative z-20 min-h-[220px] flex flex-col justify-center">
          {isUnlocking ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="flex flex-col items-center justify-center w-full"
            >
              <div className="relative w-20 h-20 mb-8">
                <div className="absolute inset-0 border-t-2 border-r-2 border-accent/80 rounded-full animate-spin" style={{ animationDuration: '2s' }}></div>
                <div className="absolute inset-2 border-b-2 border-l-2 border-primary-light/60 rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '2.5s' }}></div>
                <div className="absolute inset-4 border-t-2 border-l-2 border-ink/40 rounded-full animate-spin" style={{ animationDuration: '1.5s' }}></div>
                <div className="absolute inset-0 flex items-center justify-center">
                   <div className="w-2.5 h-2.5 bg-accent rounded-full animate-pulse shadow-[0_0_10px_color-mix(in_srgb,var(--color-accent)_80%,transparent)]"></div>
                </div>
              </div>
              <p className="text-accent tracking-[0.4em] text-xs uppercase animate-pulse drop-shadow-md">{text.entrance.granted}</p>
              <p className="text-ink/60 tracking-[0.2em] text-[9px] uppercase mt-3">{text.entrance.preparing}</p>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 1 }}
              className="w-full"
            >
              <div className="flex justify-center w-full px-1 mb-6">
                <div className="inline-flex items-center gap-2 sm:gap-4 border-y border-accent/20 py-2.5 px-3 sm:px-6 bg-gradient-to-r from-transparent via-accent/5 to-transparent w-full justify-center">
                  <p className="text-[8px] sm:text-[10px] text-accent/80 tracking-[0.08em] sm:tracking-[0.12em] uppercase font-medium leading-[1.8] whitespace-pre text-center">
                    {/* Line breaks typed in the admin are kept; lines never wrap */}
                    {text.entrance.instructions}
                  </p>
                </div>
              </div>
              <div className="relative mb-8 group/input">
                <div className="absolute -inset-1 bg-gradient-to-r from-accent/0 via-accent/20 to-accent/0 rounded-lg blur opacity-0 group-focus-within/input:opacity-100 transition duration-500"></div>
                <input 
                  ref={inputRef}
                  type={demoCode ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError(null);
                  }}
                  aria-label={text.entrance.codePlaceholder}
                  aria-invalid={!!error}
                  aria-describedby="invite-code-error"
                  onKeyDown={handleKeyDown}
                  placeholder={text.entrance.codePlaceholder} 
                  className="relative w-full bg-surface/60 border border-accent/30 rounded-sm text-accent tracking-[0.4em] text-center placeholder:tracking-widest placeholder:text-accent/30 py-4 px-4 focus:outline-none focus:border-accent focus:bg-surface/80 text-sm font-bold uppercase transition-all duration-300 shadow-inner" 
                />
                <div id="invite-code-error" role="alert" className={`absolute -bottom-6 left-0 right-0 text-[10px] text-red-400 tracking-wider text-center transition-opacity duration-300 font-medium ${error ? 'opacity-100' : 'opacity-0'}`}>
                  {error}
                </div>
              </div>
              
              <button disabled={isValidating} onClick={handleUnlock} className="relative w-full overflow-hidden bg-primary/90 border border-accent/30 text-accent hover:bg-primary hover:border-accent hover:text-accent-light px-6 py-4 text-xs tracking-[0.3em] font-medium transition-all duration-500 uppercase rounded-sm group/btn shadow-lg hover:shadow-accent/20 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed">
                {isValidating && <Loader2 className="w-4 h-4 animate-spin text-accent" />}
                <span className="relative z-10">{isValidating ? text.entrance.validating : text.entrance.button}</span>
                <div className="absolute inset-0 h-full w-0 bg-white/10 group-hover/btn:w-full transition-all duration-500 ease-out z-0"></div>
              </button>
              
              {/* Note moved to top */}
            </motion.div>
          )}
        </div>
      </motion.div>
    </section>
  );
}
