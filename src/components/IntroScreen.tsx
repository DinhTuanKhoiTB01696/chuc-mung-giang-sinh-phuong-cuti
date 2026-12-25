import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, Sparkles } from 'lucide-react';
import { SITE_CONFIG } from '../data/content';
import { audioManager } from '../utils/audioManager';

interface Props {
  onIgnite: () => void;
}

const HOLD_MS = 850;
const RING_RADIUS = 44;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function IntroScreen({ onIgnite }: Props) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [earlyHint, setEarlyHint] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const ignitedRef = useRef(false);

  const stopHold = useCallback((reset: boolean) => {
    setHolding(false);
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (reset && !ignitedRef.current) {
      setProgress(0);
    }
  }, []);

  const triggerIgnite = useCallback(() => {
    if (ignitedRef.current) return;
    ignitedRef.current = true;
    stopHold(false);
    setProgress(1);
    audioManager.revealPlaybackAfterIgnite();
    try {
      navigator.vibrate?.([25, 40, 45]);
    } catch {
      /* noop */
    }
    onIgnite();
  }, [onIgnite, stopHold]);

  const startHold = useCallback(() => {
    if (ignitedRef.current) return;
    // MUST run synchronously on first touch/pointerdown to unlock iOS Safari & Android Chrome audio
    audioManager.unlockAndPlayFromGesture();
    if (rafRef.current !== null) return;
    setEarlyHint(false);
    setHolding(true);
    startRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startRef.current;
      const p = Math.min(1, elapsed / HOLD_MS);
      setProgress(p);
      if (p >= 1) {
        triggerIgnite();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [triggerIgnite]);

  const handleRelease = useCallback(() => {
    if (ignitedRef.current) return;
    audioManager.cancelUnlockHold();
    if (progress > 0.04 && progress < 1) {
      setEarlyHint(true);
    }
    stopHold(true);
  }, [progress, stopHold]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const strokeOffset = RING_CIRCUMFERENCE * (1 - progress);

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04, filter: 'blur(8px)' }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-40 flex flex-col items-center justify-between px-6 py-10 text-center sm:py-14"
      style={{
        background:
          'radial-gradient(ellipse at 50% 42%, rgba(28, 12, 34, 0.42) 0%, rgba(11, 6, 16, 0.72) 55%, rgba(4, 3, 8, 0.88) 100%)',
      }}
    >
      {/* Top date eyebrow */}
      <motion.div
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.7 }}
        className="safe-top flex items-center gap-2 rounded-full border border-blush-200/25 bg-[#190c20]/60 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.26em] text-champagne/95 backdrop-blur-md"
      >
        <Sparkles className="h-3.5 w-3.5 text-blush-300" strokeWidth={1.7} />
        <span>{SITE_CONFIG.introEyebrow}</span>
        <Sparkles className="h-3.5 w-3.5 text-blush-300" strokeWidth={1.7} />
      </motion.div>

      {/* Center hero typography + cute cat sticker */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35, duration: 0.85 }}
        className="relative flex max-w-md flex-col items-center"
      >
        <img
          src="/stickers/sticker-envelope-cat.png"
          alt="Mèo đưa thư Giáng Sinh"
          className="animate-sticker-bob mb-3 h-20 w-20 object-contain drop-shadow-[0_10px_22px_rgba(244,114,162,0.35)] sm:h-24 sm:w-24"
          draggable={false}
        />

        <p className="font-script text-2xl text-blush-200/95 sm:text-3xl">Merry Christmas</p>
        <h1 className="text-shimmer mt-1 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          {SITE_CONFIG.recipientName}
        </h1>
        <p className="mt-4 max-w-sm text-sm font-light leading-relaxed text-blush-50/85 sm:text-[15px]">
          {SITE_CONFIG.introSubtitle}
        </p>
      </motion.div>

      {/* Bottom hold-to-ignite heart button */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.55, duration: 0.8 }}
        className="safe-bottom flex flex-col items-center gap-3"
      >
        <div className="relative flex items-center justify-center">
          {/* Ambient pulse rings */}
          <span className="animate-pulse-ring pointer-events-none absolute h-24 w-24 rounded-full border border-blush-300/40" />
          <span
            className="animate-pulse-ring pointer-events-none absolute h-24 w-24 rounded-full border border-champagne/30"
            style={{ animationDelay: '0.85s' }}
          />

          <button
            type="button"
            onTouchStart={() => {
              audioManager.unlockAndPlayFromGesture();
              startHold();
            }}
            onTouchEnd={handleRelease}
            onTouchCancel={handleRelease}
            onPointerDown={(e) => {
              audioManager.unlockAndPlayFromGesture();
              e.currentTarget.setPointerCapture?.(e.pointerId);
              startHold();
            }}
            onPointerUp={handleRelease}
            onPointerCancel={handleRelease}
            onPointerLeave={handleRelease}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !holding) {
                e.preventDefault();
                startHold();
              }
            }}
            onKeyUp={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleRelease();
              }
            }}
            onContextMenu={(e) => e.preventDefault()}
            aria-label="Nhấn giữ trái tim để mở góc Giáng Sinh màu hồng"
            className="relative flex h-24 w-24 touch-none items-center justify-center rounded-full border border-blush-200/35 bg-gradient-to-br from-[#2d1333]/85 via-[#1c0c24]/90 to-[#120718]/95 shadow-[0_0_40px_-6px_rgba(244,114,162,0.55)] backdrop-blur-xl transition-transform duration-200 active:scale-95"
          >
            {/* Progress ring */}
            <svg className="pointer-events-none absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 96 96">
              <defs>
                <linearGradient id="heartRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ff9ec2" />
                  <stop offset="100%" stopColor="#f5d293" />
                </linearGradient>
              </defs>
              <circle cx="48" cy="48" r={RING_RADIUS} fill="none" stroke="rgba(255,199,220,0.16)" strokeWidth="2.5" />
              <circle
                cx="48"
                cy="48"
                r={RING_RADIUS}
                fill="none"
                stroke="url(#heartRingGrad)"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={strokeOffset}
              />
            </svg>

            <Heart
              className={`h-9 w-9 transition-all duration-200 ${
                holding ? 'scale-115 fill-blush-300 text-blush-200' : 'animate-heartbeat fill-blush-400/75 text-blush-200'
              }`}
              strokeWidth={1.6}
            />
          </button>
        </div>

        <p className="min-h-[20px] text-xs font-medium tracking-wide text-blush-100/80">
          {holding
            ? 'Đang thắp sáng cây thông màu hồng...'
            : earlyHint
              ? 'Nhấn giữ lâu thêm xíu nữa nha người đẹp 🫶'
              : 'Nhấn giữ trái tim để mở nhé'}
        </p>

        <p className="text-[11px] text-blush-200/50">Từ {SITE_CONFIG.senderName} • Mở loa để nghe ‘để dành cho em’ nha</p>
      </motion.div>
    </motion.section>
  );
}
