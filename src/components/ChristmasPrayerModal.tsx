import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Sparkles, X } from 'lucide-react';
import { CHRISTMAS_PRAYER } from '../data/content';

interface Props {
  onClose: () => void;
  onBlessBurst: () => void;
}

/**
 * Catholic-inspired Christmas Prayer Stationery Modal
 * 100% opaque warm cream-blush paper (#FFF9F5 -> #FFF2F6) for effortless readability.
 */
export default function ChristmasPrayerModal({ onClose, onBlessBurst }: Props) {
  const [received, setReceived] = useState(false);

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06030a]/78 p-4 backdrop-blur-md"
    >
      <motion.div
        initial={{ opacity: 0, y: 22, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 270, damping: 24 }}
        onClick={(e) => e.stopPropagation()}
        style={{ background: 'linear-gradient(160deg, #FFF9F5 0%, #FFF2F6 100%)' }}
        className="stationery-paper atelier-scroll relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[28px] p-4 sm:p-5"
      >
        {/* Rose-gold fine inner stationery border */}
        <div className="stationery-inner-frame relative rounded-[22px] p-5 sm:p-7">
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng Lời Nguyện Giáng Sinh"
            className="absolute right-3.5 top-3.5 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-[#DAA5B9]/60 bg-white text-[#6B4756] shadow-sm transition hover:bg-[#FFF0F5] hover:text-[#831843]"
          >
            <X className="h-4 w-4" strokeWidth={1.9} />
          </button>

          <div className="flex flex-col items-center text-center">
            {/* Top Bethlehem Star badge */}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F2C3D5] bg-white px-3.5 py-1 text-[10.5px] font-semibold tracking-[0.16em] text-[#831843] shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-[#D9822B]" strokeWidth={1.9} />
              {CHRISTMAS_PRAYER.badge}
            </span>

            {/* Title */}
            <h2 className="mt-3 font-display text-2xl font-bold text-[#831843] sm:text-[28px]">
              {CHRISTMAS_PRAYER.title}
            </h2>

            {/* Scripture quote box */}
            <blockquote className="mt-4 w-full rounded-2xl border border-[#F2C3D5] bg-white px-4 py-3.5 shadow-[0_8px_22px_-12px_rgba(131,24,67,0.16)]">
              <p className="font-display text-[13.5px] italic leading-relaxed text-[#6D1036] sm:text-[14.5px]">
                “{CHRISTMAS_PRAYER.verse}”
              </p>
              <footer className="mt-1 text-right text-[11px] font-semibold tracking-wide text-[#8C5B6E]">
                {CHRISTMAS_PRAYER.verseRef}
              </footer>
            </blockquote>

            {/* Prayer body paragraphs */}
            <div className="mt-4 space-y-3 text-left text-[13.5px] leading-[1.78] text-[#3B1E2A] sm:text-[14.5px]">
              {CHRISTMAS_PRAYER.paragraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            {/* Handwritten signature + subtle cat sticker */}
            <div className="mt-5 flex w-full items-end justify-between gap-3 border-t border-[#EBC6D5] pt-4">
              <img
                src="/stickers/sticker-bouquet-cat.png"
                alt="Mèo tặng hoa bình an"
                draggable={false}
                className="animate-sticker-bob h-14 w-14 shrink-0 object-contain drop-shadow-[0_6px_12px_rgba(131,24,67,0.18)] sm:h-16 sm:w-16"
              />
              <p className="font-script text-right text-xl text-[#831843] sm:text-2xl">
                {CHRISTMAS_PRAYER.signature}
              </p>
            </div>

            <button
              type="button"
              onClick={handleReceive}
              className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-xs font-semibold shadow-md transition active:scale-[0.98] sm:text-sm ${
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
      </motion.div>
    </motion.div>
  );
}
