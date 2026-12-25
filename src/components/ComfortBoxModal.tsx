import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, RefreshCw, X } from 'lucide-react';
import { COMFORT_NOTES } from '../data/content';

interface Props {
  onClose: () => void;
}

/** Stationery Box: "Mở khi bà thấy mệt / tự ti" */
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06030a]/75 p-4 backdrop-blur-md"
    >
      <motion.div
        initial={{ opacity: 0, y: 22, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        onClick={(e) => e.stopPropagation()}
        className="stationery-paper paper-grain relative w-full max-w-md overflow-visible rounded-[28px] p-6 sm:p-7"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng hộp bình yên"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-espresso/15 bg-white/80 text-espresso/75 transition hover:bg-blush-50"
        >
          <X className="h-4 w-4" strokeWidth={1.9} />
        </button>

        {/* Floating cat sticker */}
        <img
          src="/stickers/sticker-flower-cat.png"
          alt="Mèo tặng hoa"
          draggable={false}
          className="animate-sticker-bob pointer-events-none absolute -top-10 left-5 h-20 w-20 object-contain drop-shadow-[0_10px_18px_rgba(43,30,33,0.28)]"
        />

        <div className="pt-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blush-100 px-3 py-1 text-[11px] font-semibold text-blush-500">
            <Heart className="h-3.5 w-3.5 fill-blush-400 text-blush-500" strokeWidth={1.8} />
            Góc bình yên nhỏ của bà
          </span>

          <h2 className="mt-2.5 font-display text-2xl font-semibold text-espresso">
            Mở khi bà thấy mệt / tự ti
          </h2>
          <p className="mt-1 text-xs text-espresso/60">
            Mỗi lần tụt mood cứ rút đại một tờ giấy nhỏ ở đây nha người đẹp.
          </p>

          <div className="mt-5 min-h-[132px] rounded-2xl border border-blush-200/80 bg-white/80 p-5 shadow-inner">
            <AnimatePresence mode="wait">
              <motion.p
                key={noteIdx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="text-[15px] leading-relaxed text-espresso"
              >
                <span className="pink-highlight font-medium">{COMFORT_NOTES[noteIdx]}</span>
              </motion.p>
            </AnimatePresence>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3">
            <span className="text-[11px] font-medium text-espresso/50">
              Lời nhắn {noteIdx + 1} / {COMFORT_NOTES.length}
            </span>
            <button
              type="button"
              onClick={nextNote}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-blush-400 to-[#e49ab0] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_8px_20px_-6px_rgba(226,82,135,0.6)] transition hover:brightness-105 active:scale-95"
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
