'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

type PreloaderPhase = 'loading' | 'revealing' | 'done';

interface PreloaderProps {
  enabled?: boolean;
  children: React.ReactNode;
}

const PreloaderContext = createContext(false);

export const usePreloaderActive = () => useContext(PreloaderContext);

const DURATION_MS = 15000;
const HOLD_AT_100_MS = 120;
const EXIT_DURATION_MS = 800;

const STATUS_MILESTONES = [
  { threshold: 0, label: 'INITIALIZING ARCHITECTURE' },
  { threshold: 18, label: 'CALIBRATING 3L GRAPHENE MATRIX' },
  { threshold: 38, label: 'ESTABLISHING SECURE TELEMETRY' },
  { threshold: 58, label: 'SYNCHRONIZING SPATIAL SUITE' },
  { threshold: 78, label: 'DEPLOYING CLIENT ACCESS PROTOCOL' },
  { threshold: 97, label: 'ACCESS GRANTED · VANTEGE ’26' },
];

export default function Preloader({ enabled = true, children }: PreloaderProps) {
  const [phase, setPhase] = useState<PreloaderPhase>(enabled ? 'loading' : 'done');
  const [percent, setPercent] = useState(0);
  const [elapsedSec, setElapsedSec] = useState('0.0');
  const [statusLabel, setStatusLabel] = useState(STATUS_MILESTONES[0].label);

  const barRef = useRef<HTMLDivElement | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const lastPercentRef = useRef(-1);
  const lastSecRef = useRef('');
  const lastStatusRef = useRef(STATUS_MILESTONES[0].label);
  const completedRef = useRef(false);

  const finalizeReveal = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;

    setPhase('done');
    document.documentElement.classList.remove('preloader-scroll-lock');
    document.body.classList.remove('preloader-scroll-lock');

    try {
      sessionStorage.setItem('vantegewear_loaded', '1');
    } catch {
      // Ignore storage errors in private browsing
    }

    window.dispatchEvent(new CustomEvent('vantege_loader_finished'));
  }, []);

  // Lock body & html scroll via class while preloader is active, restore immediately on completion
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;

    if (phase === 'done') {
      html.classList.remove('preloader-scroll-lock');
      body.classList.remove('preloader-scroll-lock');
      return;
    }

    html.classList.add('preloader-scroll-lock');
    body.classList.add('preloader-scroll-lock');

    return () => {
      html.classList.remove('preloader-scroll-lock');
      body.classList.remove('preloader-scroll-lock');
    };
  }, [phase]);

  // Smooth 15-second wall-clock rAF progress (StrictMode-safe)
  useEffect(() => {
    if (!enabled || phase !== 'loading') return;

    if (startTimeRef.current === null) {
      startTimeRef.current = performance.now();
    }

    let rafId = 0;
    let holdTimer: number | null = null;
    let reached100 = false;

    const tick = (now: number) => {
      if (startTimeRef.current === null) return;
      const elapsedMs = Math.min(DURATION_MS, Math.max(0, now - startTimeRef.current));
      const ratio = elapsedMs / DURATION_MS;
      const roundedPct = Math.min(100, Math.round(ratio * 100));
      const secText = (elapsedMs / 1000).toFixed(1);

      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${ratio})`;
      }

      if (roundedPct !== lastPercentRef.current) {
        lastPercentRef.current = roundedPct;
        setPercent(roundedPct);

        for (let i = STATUS_MILESTONES.length - 1; i >= 0; i--) {
          if (roundedPct >= STATUS_MILESTONES[i].threshold) {
            const nextLabel = STATUS_MILESTONES[i].label;
            if (nextLabel !== lastStatusRef.current) {
              lastStatusRef.current = nextLabel;
              setStatusLabel(nextLabel);
            }
            break;
          }
        }
      }

      if (secText !== lastSecRef.current) {
        lastSecRef.current = secText;
        setElapsedSec(secText);
      }

      if (elapsedMs >= DURATION_MS) {
        if (!reached100) {
          reached100 = true;
          if (barRef.current) {
            barRef.current.style.transform = 'scaleX(1)';
          }
          holdTimer = window.setTimeout(() => {
            setPhase('revealing');
          }, HOLD_AT_100_MS);
        }
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (holdTimer !== null) {
        window.clearTimeout(holdTimer);
      }
    };
  }, [enabled, phase]);

  // Safety fallback to finish exit transition if transitionend is skipped (e.g. reduced-motion or hidden tab)
  useEffect(() => {
    if (phase !== 'revealing') return;
    const timer = window.setTimeout(finalizeReveal, EXIT_DURATION_MS + 60);
    return () => window.clearTimeout(timer);
  }, [phase, finalizeReveal]);

  const isPreloading = phase !== 'done';
  const showOverlay = phase === 'loading' || phase === 'revealing';
  const isRevealing = phase === 'revealing';

  const shellClass =
    phase === 'loading'
      ? 'preloader-app-shell is-hidden'
      : phase === 'revealing'
      ? 'preloader-app-shell is-revealing'
      : 'preloader-app-shell';

  return (
    <PreloaderContext.Provider value={isPreloading}>
      {showOverlay && (
        <div
          className={`vantege-preloader fixed inset-0 z-50${isRevealing ? ' is-revealing' : ''}`}
          role="progressbar"
          aria-label="Loading VANTEGE WEAR"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          onTransitionEnd={(e) => {
            if (isRevealing && e.target === e.currentTarget && e.propertyName === 'transform') {
              finalizeReveal();
            }
          }}
        >
          {/* Subtle architectural grid & ambient radial glow */}
          <div className="preloader-grid" aria-hidden="true" />
          <div className="preloader-ambient-glow" aria-hidden="true" />

          {/* Main centered floating stage */}
          <div className="preloader-stage">
            {/* Top pill badge */}
            <div className="preloader-badge preloader-enter-1">
              <span className="preloader-live-dot" />
              <span>VANTEGE · 15S BOOT SEQUENCE</span>
            </div>

            {/* Floating anti-gravity emblem + wordmark */}
            <div className="preloader-hero preloader-enter-2">
              <div className="preloader-float-emblem">
                <div className="preloader-emblem-halo" aria-hidden="true" />
                <svg
                  className="preloader-monogram"
                  width="72"
                  height="36"
                  viewBox="0 0 40 20"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 13.5C9.5 13.5 14 10.6 18.4 6.2C20.1 4.5 22.8 4 25.2 4.8L36 8.3C30.8 8.8 27.6 10.6 24.4 13.4C20.5 16.8 14.8 17.3 9.2 15.6C7.1 15 5.4 14.2 4 13.5Z"
                    fill="url(#preloaderBrandGrad)"
                  />
                  <path
                    d="M13.5 12.6C17.2 11.4 20.6 9.3 23.8 6.8"
                    stroke="#090a0c"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient
                      id="preloaderBrandGrad"
                      x1="4"
                      y1="4"
                      x2="36"
                      y2="16"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop stopColor="#f8fafc" />
                      <stop offset="0.45" stopColor="#60a5fa" />
                      <stop offset="1" stopColor="#34d399" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>

              <div className="preloader-wordmark-group">
                <h1 className="preloader-wordmark">VANTEGE</h1>
                <p className="preloader-subtitle">HIGH-TECH OUTERWEAR &amp; SPATIAL SUITE</p>
              </div>
            </div>

            {/* Thin glowing progress bar + timer + 0-100% tabular counter */}
            <div className="preloader-progress-block preloader-enter-3">
              <div className="preloader-meta-row">
                <span className="preloader-status-label">{statusLabel}</span>
                <div className="preloader-readout-group">
                  <span className="preloader-timer-readout">{elapsedSec}s / 15.0s</span>
                  <span className="preloader-percent-readout">{percent}%</span>
                </div>
              </div>

              <div className="preloader-track">
                <div
                  ref={barRef}
                  className="preloader-track-fill"
                  style={{ transform: 'scaleX(0)' }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main page content underneath: scales from 0.98 -> 1 and fades in during reveal */}
      <div className={shellClass}>{children}</div>
    </PreloaderContext.Provider>
  );
}
