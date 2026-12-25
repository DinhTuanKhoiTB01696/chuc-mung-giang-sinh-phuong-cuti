import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, RefreshCw, X } from 'lucide-react';
import { COMFORT_NOTES } from '../data/content';

interface Props {
  onClose: () => void;
}

/**
 * Stationery Box: "Mở khi bà thấy mệt / tự ti"
 * 100% opaque warm cream-blush outer paper (#FFF9F5 -> #FFF2F6)
 * with crisp pure white message card (#FFFFFF), rose border, and high-contrast wine ink.
 */
export default function ComfortBoxModal({ onClose }: Props) {
  const [noteIdx, setNoteIdx] = useState(() => Math.floor(Math.random() * COMFORT_NOTES.length));

  const nextNote = () => {
    setNoteIdx((prev) => {
      if (COMFORT_NOTES.length <= 1) return 0;
      let next = prev;
      while (next === prev) {
        next = Math.floor(Math.random() * COMFORT_NOTES.length);
      }
      return next;
    });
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
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        onClick={(e) => e.stopPropagation()}
        style={{ background: 'linear-gradient(160deg, #FFF9F5 0%, #FFF2F6 100%)' }}
        className="stationery-paper relative w-full max-w-md overflow-visible rounded-[28px] p-4 sm:p-5"
      >
        {/* Floating cat sticker */}
        <img
          src="/stickers/sticker-flower-cat.png"
          alt="Mèo tặng hoa"
          draggable={false}
          className="animate-sticker-bob pointer-events-none absolute -top-11 left-5 z-20 h-20 w-20 object-contain drop-shadow-[0_10px_18px_rgba(59,30,42,0.28)]"
        />

        {/* Rose-gold inner stationery border */}
        <div className="stationery-inner-frame relative rounded-[22px] px-5 pb-5 pt-9 sm:px-6 sm:pb-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp bình yên"
            className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full border border-[#DAA5B9]/60 bg-white text-[#6B4756] shadow-sm transition hover:bg-[#FFF0F5] hover:text-[#7A1E42]"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F2C3D5] bg-white px-3 py-1 text-[11px] font-semibold text-[#831843]">
            <Heart className="h-3.5 w-3.5 fill-[#E0588D] text-[#E0588D]" strokeWidth={1.8} />
            Góc bình yên nhỏ của bà
          </span>

          <h2 className="mt-2.5 font-display text-2xl font-bold text-[#7A1E42]">
            Mở khi bà thấy mệt / tự ti
          </h2>
          <p className="mt-1 text-xs font-medium text-[#6B4756]">
            Mỗi lần tụt mood cứ rút đại một tờ giấy nhỏ ở đây nha người đẹp.
          </p>

          {/* Pure white opaque stationery message card with soft blush border & shadow */}
          <div className="mt-5 flex min-h-[138px] items-center rounded-2xl border border-[#F3C1D5] bg-white p-5 shadow-[0_12px_30px_-14px_rgba(122,30,66,0.2)]">
            <AnimatePresence mode="wait">
              <motion.p
                key={noteIdx}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24 }}
                className="text-[15px] font-medium leading-[1.75] text-[#3B1E2A]"
              >
                {COMFORT_NOTES[noteIdx]}
              </motion.p>
            </AnimatePresence>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3">
            <span className="text-[11.5px] font-semibold text-[#6B4756]">
              Lời nhắn {noteIdx + 1} / {COMFORT_NOTES.length}
            </span>
            <button
              type="button"
              onClick={nextNote}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#C84B7F] to-[#E27EA4] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_8px_20px_-6px_rgba(200,75,127,0.58)] transition hover:brightness-105 active:scale-95"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Rút thêm 1 mảnh nữa 💗</span>
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
