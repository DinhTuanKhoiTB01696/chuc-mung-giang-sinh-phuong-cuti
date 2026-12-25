import { type ReactNode, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, Heart, Sparkles, X } from 'lucide-react';
import type { MemoryChapter } from '../data/content';
import { switchToOutroMoment } from '../utils/audioManager';
import { isImageReady, preloadImages } from '../utils/imagePreloader';

interface Props {
  chapter: MemoryChapter;
  totalChapters: number;
  nextChapterFirstImage?: string;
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
 * Highlights ONLY 1-2 precious phrases inside a paragraph with a soft pastel pink marker stroke,
 * never highlighting an entire long block of text.
 */
function renderHighlightedText(text: string, emphasis?: string[]): ReactNode {
  if (!emphasis || emphasis.length === 0) return text;
  const escaped = emphasis
    .filter(Boolean)
    .map((phrase) => phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (escaped.length === 0) return text;

  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, idx) => {
    const isMatch = emphasis.some((p) => p.toLowerCase() === part.toLowerCase());
    if (isMatch) {
      return (
        <mark key={idx} className="marker-pink">
          {part}
        </mark>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

/**
 * IG Post + 3D Book-Flip Split-Card Modal
 * - Both pages use 100% opaque warm cream-blush fine-art stationery paper (#FFF9F5 -> #FFF2F6).
 * - Right page features subtle ruled pink stationery lines, rose-gold inner border, and soft book-spine shadow.
 */
export default function LetterModal({
  chapter,
  totalChapters,
  nextChapterFirstImage,
  onClose,
  onCompleteChapter,
}: Props) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const imgRef = useRef<HTMLImageElement>(null);

  const slide = chapter.slides[slideIdx] ?? chapter.slides[0];
  const [isLoaded, setIsLoaded] = useState(() => isImageReady(slide.image));

  useEffect(() => {
    setSlideIdx(0);
    setDirection(1);
    // Automatically transition music into the heartfelt outro monologue when opening Chapter 6/6 (fires once)
    if (chapter.id === totalChapters) {
      switchToOutroMoment();
    }
  }, [chapter.id, totalChapters]);

  // Sync loaded state when switching slides (instant if already cached or browser img.complete)
  useEffect(() => {
    const img = imgRef.current;
    if (isImageReady(slide.image) || (img && img.complete && img.naturalWidth > 0)) {
      setIsLoaded(true);
    } else {
      setIsLoaded(false);
    }
  }, [slide.image]);

  // Prioritize preloading slide i+1, rest of current chapter, and first slide of chapter m+1
  useEffect(() => {
    const nextSlide = chapter.slides[slideIdx + 1];
    preloadImages([
      nextSlide?.image,
      nextSlide?.sticker,
      nextChapterFirstImage,
      ...chapter.slides.flatMap((s) => [s.image, s.sticker]),
    ]);
  }, [chapter, slideIdx, nextChapterFirstImage]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06030a]/80 p-3 backdrop-blur-md sm:p-6"
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 280, damping: 26 }}
        onClick={(e) => e.stopPropagation()}
        style={{ perspective: 1500 }}
        className="relative w-full max-w-[440px] md:max-w-[850px]"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng mảnh ký ức"
          className="absolute -right-1 -top-2 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-[#F2C3D5] bg-[#FFF9F5] text-[#831843] shadow-lg transition hover:scale-105 hover:bg-[#FFEBF2] md:-right-3 md:-top-3"
        >
          <X className="h-4 w-4" strokeWidth={2.1} />
        </button>

        {/* 3D Book-Flip Card Surface (100% opaque warm cream-blush paper) */}
        <AnimatePresence mode="wait" custom={direction}>
          <motion.article
            key={`${chapter.id}-${slideIdx}`}
            custom={direction}
            variants={flipVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 255, damping: 24, mass: 0.9 }}
            style={{
              transformStyle: 'preserve-3d',
              background: 'linear-gradient(160deg, #FFF9F5 0%, #FFF2F6 100%)',
            }}
            className="stationery-paper relative flex max-h-[90vh] flex-col overflow-hidden rounded-[26px] md:grid md:max-h-[620px] md:grid-cols-12"
          >
            {/* LEFT (Desktop) / TOP (Mobile): 100% Opaque Stationery Photo Page + Floating Cat Sticker */}
            <div
              style={{ background: 'linear-gradient(160deg, #FFF7F3 0%, #FDECF2 100%)' }}
              className="relative flex flex-col border-b border-[#EBC6D5]/70 p-3.5 pb-3 md:col-span-6 md:justify-between md:border-b-0 md:border-r md:p-5"
            >
              {/* IG Post Mini Header */}
              <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#D95B8F] to-[#F5C784] text-white shadow-sm">
                    <Heart className="h-3.5 w-3.5 fill-white" strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0 leading-tight">
                    <p className="truncate text-xs font-semibold text-[#831843]">{chapter.orbLabel}</p>
                    <p className="truncate text-[10.5px] font-medium text-[#6B4756]">{chapter.dateTag}</p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-[#F2C3D5] bg-white px-2.5 py-0.5 text-[10.5px] font-semibold tracking-wide text-[#831843]">
                  Mảnh {chapter.id}/{totalChapters}
                </span>
              </div>

              {/* Clean 4:5 / 4:3 Photo Frame with soft rose-cream shimmer while decoding */}
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#ECC6D6] bg-[#F8E7EE] shadow-[0_8px_24px_-10px_rgba(110,45,70,0.22)] sm:aspect-square md:aspect-[4/5]">
                {!isLoaded && (
                  <div className="photo-shimmer pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2">
                    <Heart
                      className="h-7 w-7 animate-pulse fill-[#F48FB1]/55 text-[#D95B8F]"
                      strokeWidth={1.7}
                    />
                    <span className="text-[11px] font-medium text-[#831843]/70">Đang mở ảnh xinh...</span>
                  </div>
                )}

                <img
                  key={slide.image}
                  ref={imgRef}
                  src={slide.image}
                  alt={slide.imageCaption}
                  decoding="async"
                  fetchPriority="high"
                  loading="eager"
                  onLoad={() => setIsLoaded(true)}
                  onError={() => setIsLoaded(true)}
                  className={`h-full w-full object-cover transition-opacity duration-300 ${
                    isLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
                  style={{ objectPosition: slide.imagePosition ?? '50% 22%' }}
                />

                {/* IG Story progress segments */}
                <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex gap-1.5">
                  {chapter.slides.map((_, idx) => (
                    <span
                      key={idx}
                      className="h-1 flex-1 overflow-hidden rounded-full bg-white/40 backdrop-blur-sm"
                    >
                      <span
                        className={`block h-full rounded-full transition-all duration-300 ${
                          idx <= slideIdx ? 'w-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]' : 'w-0'
                        }`}
                      />
                    </span>
                  ))}
                </div>

                {/* Soft bottom vignette for caption */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
                <p className="absolute inset-x-3 bottom-2.5 pr-14 text-[11px] font-medium leading-snug text-white drop-shadow sm:text-xs">
                  {slide.imageCaption}
                </p>
              </div>

              {/* Floating HD Die-Cut Cat Sticker */}
              <img
                src={slide.sticker}
                alt="Sticker mèo dễ thương"
                draggable={false}
                className="animate-sticker-bob pointer-events-none absolute bottom-1.5 right-2.5 z-20 h-16 w-16 object-contain drop-shadow-[0_8px_14px_rgba(59,30,42,0.28)] sm:h-20 sm:w-20 md:-right-6 md:bottom-4 md:h-24 md:w-24"
              />
            </div>

            {/* RIGHT (Desktop) / BOTTOM (Mobile): 100% Opaque Ruled Real Stationery Letter Page */}
            <div className="letter-ruled-page atelier-scroll flex flex-1 flex-col overflow-y-auto p-3.5 sm:p-4 md:col-span-6 md:p-5">
              {/* Fine Rose-Gold Inner Stationery Frame */}
              <div className="stationery-inner-frame flex flex-1 flex-col justify-between rounded-[18px] px-4 py-4 sm:px-5 sm:py-5">
                <div>
                  {/* Page meta row */}
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#6B4756]">
                    <span className="inline-flex items-center gap-1 text-[#9D2A59]">
                      <Sparkles className="h-3.5 w-3.5" strokeWidth={1.9} />
                      Trang {slideIdx + 1} / {chapter.slides.length}
                    </span>
                    <span className="font-script text-base text-[#831843]/80">25 • 12 • 2026</span>
                  </div>

                  {/* Chapter Title in Playfair Display (#831843) */}
                  <h2 className="mt-1.5 font-display text-lg font-bold leading-snug text-[#831843] sm:text-xl md:text-[22px]">
                    {chapter.title}
                  </h2>

                  <div className="my-3 h-px w-16 bg-gradient-to-r from-[#DAA5B9] to-transparent" />

                  {/* Authentic Story Paragraph (#3B1E2A dark wine ink + selective 1-2 phrase marker) */}
                  <p className="text-[14px] leading-[1.85] text-[#3B1E2A] sm:text-[15px]">
                    {renderHighlightedText(slide.text, slide.emphasis)}
                  </p>

                  {/* Compact Quote Callout (NO full-paragraph marker) */}
                  {slide.highlight && (
                    <blockquote className="mt-4 rounded-xl border border-[#F0C2D4] border-l-[3px] border-l-[#C84B7F] bg-white px-3.5 py-2.5 shadow-[0_6px_18px_-12px_rgba(131,24,67,0.2)]">
                      <p className="font-display text-[13.5px] italic leading-relaxed text-[#6D1036] sm:text-[14px]">
                        “{slide.highlight}”
                      </p>
                    </blockquote>
                  )}

                  {/* Handwritten Emotional Pause Signature */}
                  {slide.signature && (
                    <p className="mt-3.5 text-right font-script text-lg italic text-[#831843]/85 sm:text-xl">
                      {slide.signature}
                    </p>
                  )}
                </div>

                {/* Action Row */}
                <div className="mt-5 pt-1">
                  {chapter.id === 1 && slideIdx === 0 && (
                    <p className="mb-2 text-center text-[11px] font-medium text-[#831843]/80">
                      <span className="inline-block rounded-full border border-[#F0C4D6] bg-white/95 px-2.5 py-0.5">
                        Chạm nút hồng để lật trang • Đọc hết để mở mảnh tiếp theo
                      </span>
                    </p>
                  )}

                  <div className="flex items-center gap-2.5">
                    {slideIdx > 0 && (
                      <button
                        type="button"
                        onClick={handlePrev}
                        aria-label="Trang trước"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#E6B8CA] bg-white text-[#7A1E42] shadow-sm transition hover:bg-[#FFF0F5] active:scale-95"
                      >
                        <ChevronLeft className="h-4 w-4" strokeWidth={2.2} />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleNext}
                      className="flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#C84B7F] via-[#DF6898] to-[#E589AC] px-4 text-xs font-semibold tracking-wide text-white shadow-[0_10px_24px_-8px_rgba(200,75,127,0.65)] transition hover:brightness-105 active:scale-[0.98] sm:text-sm"
                    >
                      <span>{slide.nextButtonText}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.article>
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
