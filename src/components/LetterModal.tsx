import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, Heart, Sparkles, X } from 'lucide-react';
import type { MemoryChapter } from '../data/content';

interface Props {
  chapter: MemoryChapter;
  totalChapters: number;
  onClose: () => void;
  onCompleteChapter: (chapterId: number) => void;
}

const flipVariants = {
  enter: (direction: number) => ({
    opacity: 0,
    rotateY: direction >= 0 ? 28 : -28,
    x: direction >= 0 ? 34 : -34,
    scale: 0.96,
  }),
  center: {
    opacity: 1,
    rotateY: 0,
    x: 0,
    scale: 1,
  },
  exit: (direction: number) => ({
    opacity: 0,
    rotateY: direction >= 0 ? -28 : 28,
    x: direction >= 0 ? -34 : 34,
    scale: 0.96,
  }),
};

/**
 * IG Post + 3D Book-Flip Split-Card Modal
 * - Desktop: Left = edited photo + floating die-cut cat sticker; Right = cream-blush stationery card
 * - Mobile: Top = edited photo + floating die-cut cat sticker; Bottom = cream-blush stationery card
 */
export default function LetterModal({ chapter, totalChapters, onClose, onCompleteChapter }: Props) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [direction, setDirection] = useState(1);

  // Reset to first slide whenever switching chapters
  useEffect(() => {
    setSlideIdx(0);
    setDirection(1);
  }, [chapter.id]);

  // Preload all slide photos & stickers in this chapter for instant book-flip transitions
  useEffect(() => {
    chapter.slides.forEach((s) => {
      const img = new Image();
      img.src = s.image;
      const stk = new Image();
      stk.src = s.sticker;
    });
  }, [chapter]);

  // Escape key closes modal cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const slide = chapter.slides[slideIdx] ?? chapter.slides[0];
  const isLastSlide = slideIdx === chapter.slides.length - 1;

  const handleNext = () => {
    if (!isLastSlide) {
      setDirection(1);
      setSlideIdx((i) => i + 1);
      return;
    }
    onCompleteChapter(chapter.id);
  };

  const handlePrev = () => {
    if (slideIdx <= 0) return;
    setDirection(-1);
    setSlideIdx((i) => i - 1);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06030a]/78 p-3 backdrop-blur-md sm:p-6"
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 280, damping: 26 }}
        onClick={(e) => e.stopPropagation()}
        style={{ perspective: 1500 }}
        className="relative w-full max-w-[430px] md:max-w-[820px]"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng mảnh ký ức"
          className="absolute -right-1 -top-2 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-blush-200/40 bg-[#1a0d22]/90 text-blush-50 shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-[#2c1538] md:-right-3 md:-top-3"
        >
          <X className="h-4 w-4" strokeWidth={1.9} />
        </button>

        {/* 3D Book-Flip Card Surface */}
        <AnimatePresence mode="wait" custom={direction}>
          <motion.article
            key={`${chapter.id}-${slideIdx}`}
            custom={direction}
            variants={flipVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 255, damping: 24, mass: 0.9 }}
            style={{ transformStyle: 'preserve-3d' }}
            className="stationery-paper paper-grain relative flex max-h-[89vh] flex-col overflow-hidden rounded-[26px] md:grid md:max-h-[600px] md:grid-cols-12"
          >
            {/* LEFT (Desktop) / TOP (Mobile): IG-Style Photo Frame + Floating Cat Sticker */}
            <div className="relative flex flex-col bg-[#f3e5e0] p-3 pb-2.5 md:col-span-6 md:justify-between md:p-4">
              {/* IG Post Mini Header */}
              <div className="mb-2 flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-blush-400 to-champagne text-white shadow-sm">
                    <Heart className="h-3.5 w-3.5 fill-white" strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0 leading-tight">
                    <p className="truncate text-xs font-semibold text-espresso">{chapter.orbLabel}</p>
                    <p className="truncate text-[10px] font-medium text-espresso/60">{chapter.dateTag}</p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-blush-100 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-blush-500">
                  Mảnh {chapter.id}/{totalChapters}
                </span>
              </div>

              {/* Clean 4:5 / square IG Photo Crop */}
              <div className="relative overflow-hidden rounded-2xl bg-[#e7d4ce] shadow-inner aspect-[4/3] sm:aspect-[4/4] md:aspect-[4/5]">
                <img
                  src={slide.image}
                  alt={slide.imageCaption}
                  className="h-full w-full object-cover object-center transition-transform duration-700"
                  loading="eager"
                />

                {/* IG Story-style slide progress bars at top of photo */}
                <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex gap-1.5">
                  {chapter.slides.map((_, idx) => (
                    <span
                      key={idx}
                      className="h-1 flex-1 overflow-hidden rounded-full bg-white/35 backdrop-blur-sm"
                    >
                      <span
                        className={`block h-full rounded-full transition-all duration-300 ${
                          idx <= slideIdx ? 'w-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)]' : 'w-0'
                        }`}
                      />
                    </span>
                  ))}
                </div>

                {/* Soft bottom gradient for legible caption */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />
                <p className="absolute inset-x-3 bottom-2.5 pr-12 text-[11px] font-medium leading-snug text-white drop-shadow sm:text-xs">
                  {slide.imageCaption}
                </p>
              </div>

              {/* Floating HD Die-Cut Cat Sticker */}
              <img
                src={slide.sticker}
                alt="Sticker mèo dễ thương"
                draggable={false}
                className="animate-sticker-bob pointer-events-none absolute bottom-1 right-2 z-20 h-16 w-16 object-contain drop-shadow-[0_8px_14px_rgba(43,30,33,0.28)] sm:h-20 sm:w-20 md:-right-6 md:bottom-3 md:h-24 md:w-24"
              />
            </div>

            {/* RIGHT (Desktop) / BOTTOM (Mobile): Cream-Blush Stationery Card */}
            <div className="atelier-scroll flex flex-1 flex-col justify-between overflow-y-auto px-5 pb-5 pt-4 md:col-span-6 md:px-7 md:py-7">
              <div>
                {/* Top meta row */}
                <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-espresso/55">
                  <span className="inline-flex items-center gap-1 text-blush-500">
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} />
                    Trang {slideIdx + 1} / {chapter.slides.length}
                  </span>
                  <span className="font-script text-base text-espresso/65">25 • 12 • 2026</span>
                </div>

                {/* Chapter title */}
                <h2 className="mt-1.5 font-display text-lg font-semibold leading-snug text-espresso sm:text-xl md:text-[22px]">
                  {chapter.title}
                </h2>

                <div className="my-3 h-px w-14 bg-gradient-to-r from-blush-300 to-transparent" />

                {/* Short authentic story text */}
                <p className="text-[13.5px] leading-[1.75] text-espresso/90 sm:text-[14.5px] md:text-[15px]">
                  {slide.text}
                </p>

                {/* Pastel pink highlighter quote */}
                {slide.highlight && (
                  <div className="mt-3.5 rounded-xl border border-blush-200/75 bg-blush-50/75 px-3.5 py-2.5">
                    <p className="font-display text-[13.5px] italic leading-relaxed text-espresso sm:text-[14.5px]">
                      “<span className="pink-highlight font-medium not-italic">{slide.highlight}</span>”
                    </p>
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="mt-5 flex items-center gap-2.5 pt-1">
                {slideIdx > 0 && (
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Trang trước"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-espresso/15 bg-white/75 text-espresso/75 transition hover:border-blush-300 hover:bg-blush-50 hover:text-espresso active:scale-95"
                  >
                    <ChevronLeft className="h-4 w-4" strokeWidth={2} />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleNext}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blush-400 via-[#e879a5] to-[#e49ab0] px-4 text-xs font-semibold tracking-wide text-white shadow-[0_10px_24px_-8px_rgba(226,82,135,0.65)] transition hover:brightness-105 active:scale-[0.98] sm:text-sm"
                >
                  <span>{slide.nextButtonText}</span>
                </button>
              </div>
            </div>
          </motion.article>
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
