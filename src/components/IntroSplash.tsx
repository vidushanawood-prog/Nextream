import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Volume2, SkipForward } from 'lucide-react';

interface IntroSplashProps {
  onComplete: () => void;
}

/**
 * Synthesizes a deep cinematic resonant "ta-dum" chord using the Web Audio API.
 */
export function playNetStreamChord() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // First impact ("Ta")
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(73.42, now); // D2
    osc1.frequency.exponentialRampToValueAtTime(55.0, now + 0.16);
    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.linearRampToValueAtTime(0.35, now + 0.02);
    gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.24);

    // Second resonant chord ("DUM")
    const chordFreqs = [110.0, 146.83, 220.0, 277.18, 329.63]; // A major / Dmaj9 warm cinema swell
    chordFreqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, now + 0.18);

      const maxGain = idx === 0 ? 0.18 : 0.12;
      gain.gain.setValueAtTime(0.0001, now + 0.18);
      gain.gain.linearRampToValueAtTime(maxGain, now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 2.1);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + 0.18);
      osc.stop(now + 2.15);
    });
  } catch {
    // Ignore Web Audio blocks when un-interacted
  }
}

export const IntroSplash: React.FC<IntroSplashProps> = ({ onComplete }) => {
  const [phase, setPhase] = useState<'enter' | 'zoom' | 'done'>('enter');
  const [soundPlayed, setSoundPlayed] = useState(false);
  const completedRef = useRef(false);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setPhase('done');
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    const zoomTimer = setTimeout(() => {
      setPhase('zoom');
    }, 1800);

    const endTimer = setTimeout(() => {
      finishIntro();
    }, 2850);

    return () => {
      clearTimeout(zoomTimer);
      clearTimeout(endTimer);
    };
  }, [finishIntro]);

  const handleInteractionChime = () => {
    if (!soundPlayed) {
      playNetStreamChord();
      setSoundPlayed(true);
    }
  };

  return (
    <div
      onClick={handleInteractionChime}
      className="fixed inset-0 z-50 bg-[#080808] flex flex-col items-center justify-center overflow-hidden select-none"
    >
      {/* Subtle Crimson Radial Glow */}
      <div
        className={`pointer-events-none absolute w-[520px] h-[520px] rounded-full bg-[#E50914]/25 blur-[130px] transition-all duration-1000 ${
          phase === 'zoom' ? 'scale-[2.6] opacity-0' : 'scale-100 opacity-100'
        }`}
      />

      {/* Vertical Spectrum Light Pillars */}
      <div
        className={`pointer-events-none absolute inset-0 flex items-center justify-center gap-2 transition-all duration-700 ${
          phase === 'zoom' ? 'scale-[3.5] opacity-100' : 'scale-75 opacity-25'
        }`}
      >
        <div className="w-1.5 h-64 bg-gradient-to-b from-transparent via-[#E50914] to-transparent blur-[1px]" />
        <div className="w-3 h-80 bg-gradient-to-b from-transparent via-[#ff2a36] to-transparent blur-[2px]" />
        <div className="w-1 h-56 bg-gradient-to-b from-transparent via-amber-500/70 to-transparent blur-[1px]" />
        <div className="w-2.5 h-72 bg-gradient-to-b from-transparent via-[#E50914] to-transparent blur-[1px]" />
      </div>

      {/* Central N Monogram & NETSTREAM Wordmark */}
      <div
        className={`relative z-10 flex flex-col items-center transition-all duration-700 ease-out ${
          phase === 'zoom' ? 'scale-[2.4] opacity-0' : 'scale-100 opacity-100'
        }`}
      >
        {/* Stylized N Ribbon Emblem */}
        <div className="relative w-24 h-32 mb-5 flex items-center justify-center">
          <div className="absolute left-2 top-0 bottom-0 w-6 bg-[#b80710] rounded-xs shadow-lg" />
          <div className="absolute right-2 top-0 bottom-0 w-6 bg-[#b80710] rounded-xs shadow-lg" />
          <div
            className="w-6 h-36 bg-gradient-to-b from-[#ff1f2a] via-[#E50914] to-[#99050d] rounded-xs shadow-[0_0_35px_rgba(229,9,20,0.85)]"
            style={{ transform: 'skewX(-21deg)' }}
          />
        </div>

        <h1 className="font-display text-5xl sm:text-6xl tracking-[0.22em] text-white drop-shadow-[0_4px_24px_rgba(229,9,20,0.65)]">
          NETSTREAM
        </h1>
        <p className="mt-2 text-xs tracking-[0.26em] uppercase text-neutral-400">
          INTERNET ARCHIVE FEATURE CINEMA
        </p>
      </div>

      {/* Bottom Interactive Controls (Sound Chime & Skip Intro) */}
      <div className="absolute bottom-8 inset-x-0 px-8 flex items-center justify-between max-w-4xl mx-auto z-20">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            playNetStreamChord();
            setSoundPlayed(true);
          }}
          className="px-3.5 py-2 rounded bg-neutral-900/90 hover:bg-neutral-800 border border-neutral-700 text-xs font-medium text-neutral-200 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Volume2 className="w-3.5 h-3.5 text-[#E50914]" />
          <span>{soundPlayed ? 'Replay Ta-Dum Chord' : 'Play Intro Sound'}</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            finishIntro();
          }}
          className="px-4 py-2 rounded bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Skip Intro</span>
          <SkipForward className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
