import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Sparkles, X } from 'lucide-react';
import { CHRISTMAS_PRAYER } from '../data/content';

interface Props {
  onClose: () => void;
  onBlessBurst: () => void;
}

interface HighlightRule {
  phrase: string;
  isName?: boolean;
}

const PARAGRAPH_HIGHLIGHTS: HighlightRule[][] = [
  [
    { phrase: 'Nguyễn Mỹ Phương', isName: true },
    { phrase: 'một lời cầu nguyện thật lòng' },
  ],
  [
    { phrase: 'Chúa Hài Đồng luôn ở cùng' },
    { phrase: 'bình an trong tâm hồn' },
    { phrase: 'bớt tự ti lại' },
  ],
  [
    { phrase: 'được Chúa chúc lành, thuận lợi và dư dả đủ đầy' },
    { phrase: 'tự tin, tự chủ' },
  ],
  [{ phrase: 'tình yêu và hồng ân của Chúa' }],
];

function renderPrayerParagraph(text: string, rules: HighlightRule[]): ReactNode {
  if (!rules.length) return text;
  const escaped = rules.map((r) => r.phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, idx) => {
    const matched = rules.find((r) => r.phrase.toLowerCase() === part.toLowerCase());
    if (!matched) return <span key={idx}>{part}</span>;
    if (matched.isName) {
      return (
        <mark
          key={idx}
          style={{
            background: 'linear-gradient(180deg, transparent 42%, #FBCFE8 42%, #FBCFE8 94%, transparent 94%)',
            boxDecorationBreak: 'clone',
            WebkitBoxDecorationBreak: 'clone',
          }}
          className="rounded px-1 font-bold text-[#831843] underline decoration-[#D95B8F]/70 decoration-2 underline-offset-2"
        >
          {part}
        </mark>
      );
    }
    return (
      <mark
        key={idx}
        style={{
          background: 'linear-gradient(180deg, transparent 52%, #FFD6E7 52%, #FFD6E7 92%, transparent 92%)',
          boxDecorationBreak: 'clone',
          WebkitBoxDecorationBreak: 'clone',
        }}
        className="rounded-[3px] px-0.5 font-semibold text-[#7A123A]"
      >
        {part}
      </mark>
    );
  });
}

/**
 * Catholic-inspired Christmas Prayer Stationery Modal
 * - 100% opaque warm cream-blush paper (#FFF9F5 -> #FFF2F6)
 * - Highlighted key blessings + Phương's name in rich wine-red
 * - Compact layout + auto-hiding scroll cue so the Amen button is never missed
 */
export default function ChristmasPrayerModal({ onClose, onBlessBurst }: Props) {
  const [received, setReceived] = useState(false);
  const [showScrollHint, setShowScrollHint] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const updateScrollHint = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const remaining = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollHint(remaining > 22);
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(updateScrollHint);
    window.addEventListener('resize', updateScrollHint);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateScrollHint);
    };
  }, [updateScrollHint]);

  const handleReceive = () => {
    setReceived(true);
    onBlessBurst();
    try {
      navigator.vibrate?.([20, 35, 25]);
    } catch {
      /* noop */
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06030a]/78 p-3 backdrop-blur-md sm:p-4"
    >
      <motion.div
        ref={scrollRef}
        onScroll={updateScrollHint}
        initial={{ opacity: 0, y: 22, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 270, damping: 24 }}
        onClick={(e) => e.stopPropagation()}
        style={{ background: 'linear-gradient(160deg, #FFF9F5 0%, #FFF2F6 100%)' }}
        className="stationery-paper atelier-scroll relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[26px] p-3.5 sm:p-4"
      >
        {/* Rose-gold fine inner stationery border */}
        <div className="stationery-inner-frame relative rounded-[20px] p-4 sm:p-5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng Lời Nguyện Giáng Sinh"
            className="absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-[#DAA5B9]/60 bg-white text-[#6B4756] shadow-sm transition hover:bg-[#FFF0F5] hover:text-[#831843]"
          >
            <X className="h-4 w-4" strokeWidth={1.9} />
          </button>

          <div className="flex flex-col items-center text-center">
            {/* Top Bethlehem Star badge */}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F2C3D5] bg-white px-3 py-0.5 text-[10px] font-semibold tracking-[0.15em] text-[#831843] shadow-sm">
              <Sparkles className="h-3 w-3 text-[#D9822B]" strokeWidth={1.9} />
              {CHRISTMAS_PRAYER.badge}
            </span>

            {/* Title */}
            <h2 className="mt-2 font-display text-xl font-bold text-[#831843] sm:text-2xl">
              {CHRISTMAS_PRAYER.title}
            </h2>

            {/* Scripture quote box */}
            <blockquote className="mt-2.5 w-full rounded-xl border border-[#F2C3D5] bg-white px-3.5 py-2.5 shadow-[0_6px_18px_-12px_rgba(131,24,67,0.16)]">
              <p className="font-display text-[13px] italic leading-relaxed text-[#6D1036] sm:text-[13.5px]">
                “{CHRISTMAS_PRAYER.verse}”
              </p>
              <footer className="mt-0.5 text-right text-[10.5px] font-semibold tracking-wide text-[#8C5B6E]">
                {CHRISTMAS_PRAYER.verseRef}
              </footer>
            </blockquote>

            {/* Prayer body paragraphs with highlighted name & blessings */}
            <div className="mt-3 space-y-2.5 text-left text-[13.5px] leading-[1.7] text-[#3B1E2A] sm:text-[14px]">
              {CHRISTMAS_PRAYER.paragraphs.map((para, idx) => (
                <p key={idx}>{renderPrayerParagraph(para, PARAGRAPH_HIGHLIGHTS[idx] ?? [])}</p>
              ))}
            </div>

            {/* Handwritten signature + subtle cat sticker */}
            <div className="mt-3.5 flex w-full items-end justify-between gap-2 border-t border-[#EBC6D5] pt-3">
              <img
                src="/stickers/sticker-bouquet-cat.png"
                alt="Mèo tặng hoa bình an"
                draggable={false}
                className="animate-sticker-bob h-12 w-12 shrink-0 object-contain drop-shadow-[0_6px_12px_rgba(131,24,67,0.18)] sm:h-14 sm:w-14"
              />
              <p className="font-script text-right text-xl text-[#831843] sm:text-2xl">
                {CHRISTMAS_PRAYER.signature}
              </p>
            </div>

            <button
              type="button"
              onClick={handleReceive}
              className={`mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-semibold shadow-md transition active:scale-[0.98] sm:py-3 sm:text-sm ${
                received
                  ? 'bg-[#7A1E42] text-white shadow-[#7A1E42]/30'
                  : 'bg-gradient-to-r from-[#C84B7F] via-[#D96B96] to-[#E28AA8] text-white shadow-[#C84B7F]/35 hover:brightness-105'
              }`}
            >
              {received ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={2.3} />
                  <span>Đã nhận lời chúc bình an rồi nha 🫶</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" strokeWidth={1.9} />
                  <span>Amen • Nhận lời nguyện bình an 🫶</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Sticky subtle scroll hint when content overflows and user hasn't scrolled to the bottom yet */}
        {showScrollHint && (
          <div className="pointer-events-none sticky bottom-1.5 z-20 mt-2 flex justify-center">
            <span className="rounded-full border border-[#EBBCD0] bg-[#FFF7FA]/95 px-3 py-1 text-[11px] font-semibold text-[#831843] shadow-md backdrop-blur-sm">
              ↓ Cuộn nhẹ đọc hết lời nguyện rồi bấm nút Amen nha
            </span>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
