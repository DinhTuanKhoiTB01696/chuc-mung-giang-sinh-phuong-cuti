import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, ArrowRight, Sparkles } from 'lucide-react';
import type { MemoryLetter } from '../data/content';
import { SITE_CONFIG } from '../data/content';

interface Props {
  letter: MemoryLetter;
  index: number;
  total: number;
  onClose: () => void;
  onNext: () => void;
  onFinale: () => void;
}

/** Polaroid that only appears if the photo actually loads — never a broken icon. */
function Polaroid({ src, caption, tilt }: { src: string; caption: string; tilt: number }) {
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  if (state === 'error') return null;
  return (
    <motion.figure
      initial={{ opacity: 0, rotate: 0, y: 10 }}
      animate={state === 'ok' ? { opacity: 1, rotate: tilt, y: 0 } : { opacity: 0 }}
      transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
      className={`${state === 'ok' ? 'mx-auto mb-6 block' : 'absolute h-0 w-0 overflow-hidden'} w-[78%] max-w-[260px] rounded-[4px] bg-[#fdf8ef] p-2.5 pb-9 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.7)]`}
    >
      <div className="relative overflow-hidden rounded-[2px]">
        <img
          src={src}
          alt={caption}
          loading="eager"
          onLoad={() => setState('ok')}
          onError={() => setState('error')}
          className="aspect-[4/5] w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/15 to-white/30 mix-blend-screen" />
      </div>
      <figcaption className="absolute bottom-2 left-0 right-0 text-center font-script text-lg text-[#6b4a3a]">
        {caption}
      </figcaption>
    </motion.figure>
  );
}

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.18, delayChildren: 0.45 } },
};
const item = {
  hidden: { opacity: 0, y: 14, filter: 'blur(6px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.9, ease: [0.2, 0.7, 0.2, 1] } },
};

/** Act 3 — wax-sealed frosted glass letter. */
export default function LetterModal({ letter, index, total, onClose, onNext, onFinale }: Props) {
  const isLast = index === total - 1;

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.45 } }}
    >
      <motion.button
        type="button"
        aria-label="Đóng thư"
        onClick={onClose}
        className="absolute inset-0 bg-[#030510]/55 backdrop-blur-[3px]"
      />

      <motion.article
        key={letter.id}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`letter-title-${letter.id}`}
        initial={{ y: 60, opacity: 0, scale: 0.96 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 40, opacity: 0, scale: 0.97 }}
        transition={{ type: 'spring', damping: 26, stiffness: 220 }}
        className="glass-strong relative flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px]"
      >
        {/* top shine */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-200/70 to-transparent" />
        <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-amber-200/10 blur-3xl" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute right-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full border border-amber-200/20 bg-white/5 text-amber-50/70 transition hover:bg-white/15 hover:text-amber-50"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="letter-scroll overflow-y-auto px-6 pb-4 pt-8 sm:px-10 sm:pt-10">
          {/* wax seal */}
          <motion.div
            initial={{ scale: 0, rotate: -40 }}
            animate={{ scale: 1, rotate: -8 }}
            transition={{ type: 'spring', damping: 12, stiffness: 180, delay: 0.15 }}
            className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full"
            style={{
              background: 'radial-gradient(circle at 35% 30%, #ff9cbd 0%, #d94a7b 45%, #8e1f48 100%)',
              boxShadow: '0 6px 18px rgba(142,31,72,0.6), inset 0 -4px 8px rgba(0,0,0,0.35), inset 0 3px 6px rgba(255,255,255,0.35), 0 0 30px rgba(255,122,168,0.45)',
            }}
          >
            <div className="grid h-11 w-11 place-items-center rounded-full border border-white/25">
              <span className="font-script text-2xl font-bold text-rose-50/95 drop-shadow">P</span>
            </div>
          </motion.div>

          <motion.div variants={container} initial="hidden" animate="show">
            <motion.p variants={item} className="text-center text-[11px] font-medium uppercase tracking-[0.3em] text-amber-200/80">
              ✦ {letter.chapter} • {String(index + 1).padStart(2, '0')}/{String(total).padStart(2, '0')} ✦
            </motion.p>
            <motion.h2
              variants={item}
              id={`letter-title-${letter.id}`}
              className="text-shimmer mt-3 text-center font-display text-[1.7rem] font-bold leading-tight sm:text-4xl"
            >
              {letter.title}
            </motion.h2>
            <motion.p variants={item} className="mt-2 text-center font-display text-[15px] italic text-rose-200/80 sm:text-base">
              {letter.subtitle}
            </motion.p>

            <motion.div variants={item} className="mx-auto my-6 flex items-center justify-center gap-3 text-amber-200/60">
              <span className="h-px w-12 bg-gradient-to-r from-transparent to-amber-200/50" />
              <span className="text-xs">❄</span>
              <span className="h-px w-12 bg-gradient-to-l from-transparent to-amber-200/50" />
            </motion.div>

            {letter.image && (
              <motion.div variants={item}>
                <Polaroid src={letter.image} caption={letter.orbLabel.split('•')[1]?.trim() ?? ''} tilt={index % 2 === 0 ? -3 : 3} />
              </motion.div>
            )}

            {letter.paragraphs.map((p, i) => (
              <motion.p
                key={i}
                variants={item}
                className="mb-4 text-[15px] font-light leading-[1.85] text-amber-50/90 first-letter:font-display first-letter:text-2xl first-letter:text-amber-200 sm:text-[16px]"
              >
                {p}
              </motion.p>
            ))}

            <motion.blockquote
              variants={item}
              className="relative my-6 rounded-2xl border border-amber-200/20 bg-gradient-to-br from-amber-200/10 to-rose-300/5 px-5 py-4 text-center font-display text-[17px] italic leading-relaxed text-amber-100"
            >
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-transparent px-2 font-display text-3xl leading-none text-amber-200/70">“</span>
              {letter.quote}
            </motion.blockquote>

            <motion.p variants={item} className="mb-2 text-right font-script text-2xl text-rose-200 glow-text">
              — {letter.signature}
            </motion.p>

            {isLast && (
              <motion.div variants={item} className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={onFinale}
                  className="group relative overflow-hidden rounded-full px-6 py-3.5 text-[15px] font-semibold text-[#2a1606] shadow-[0_0_40px_-4px_rgba(255,215,130,0.85)] transition-transform active:scale-95"
                  style={{ background: 'linear-gradient(100deg, #ffd782, #fff6e5 45%, #ffb0cb)' }}
                >
                  <span className="relative z-10 flex items-center gap-2">
                    <Sparkles className="h-4 w-4" />
                    {SITE_CONFIG.finaleCta}
                  </span>
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/70 to-transparent transition-transform duration-1000 group-hover:translate-x-full" />
                </button>
              </motion.div>
            )}
          </motion.div>
        </div>

        <div className="safe-bottom flex gap-3 border-t border-amber-200/10 bg-[#0b1026]/40 px-6 pt-3.5 sm:px-10">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full border border-amber-200/25 bg-white/5 py-3 text-sm font-medium text-amber-50/85 transition hover:bg-white/10"
          >
            Đóng lại
          </button>
          <button
            type="button"
            onClick={onNext}
            className="flex flex-[1.4] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-200/90 to-rose-300/90 py-3 text-sm font-semibold text-[#2a1606] shadow-[0_0_24px_-6px_rgba(255,215,130,0.8)] transition active:scale-[0.98]"
          >
            {isLast ? 'Về ngôi sao đầu tiên' : 'Ngôi sao tiếp theo'} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </motion.article>
    </motion.div>
  );
}
