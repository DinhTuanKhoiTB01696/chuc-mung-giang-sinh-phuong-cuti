import { motion } from 'framer-motion';
import { Camera, X } from 'lucide-react';
import { SITE_CONFIG } from '../data/content';

interface Props {
  onCleanView: () => void;
  onClose: () => void;
}

/** Act 4 — grand celebration banner. */
export default function FinaleOverlay({ onCleanView, onClose }: Props) {
  return (
    <motion.div
      className="pointer-events-none fixed inset-x-0 top-[13%] z-40 flex justify-center px-5 sm:top-[10%]"
      initial={{ opacity: 0, y: -24, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -16, scale: 0.97, transition: { duration: 0.5 } }}
      transition={{ delay: 1.4, duration: 1.2, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <div className="glass-strong pointer-events-auto relative w-full max-w-md rounded-[26px] px-6 pb-5 pt-6 text-center">
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-amber-50/60 transition hover:bg-white/10 hover:text-amber-50"
        >
          <X className="h-4 w-4" />
        </button>
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 1.8, type: 'spring', damping: 10 }}
          className="animate-heartbeat mx-auto mb-2 text-3xl"
        >
          💖
        </motion.div>
        <h2 className="text-shimmer font-display text-[1.9rem] font-bold italic leading-tight sm:text-4xl">
          {SITE_CONFIG.finaleTitle}
        </h2>
        <p className="mx-auto mt-3 max-w-sm text-[15px] font-light leading-relaxed text-amber-50/85">
          {SITE_CONFIG.finaleMessage}
        </p>
        <p className="mt-3 font-script text-xl text-rose-200 glow-text">— {SITE_CONFIG.senderName} —</p>
        <button
          type="button"
          onClick={onCleanView}
          className="mt-5 inline-flex items-center gap-2 rounded-full border border-amber-200/35 bg-white/10 px-5 py-2.5 text-sm font-medium text-amber-50 transition hover:bg-white/15 active:scale-95"
        >
          <Camera className="h-4 w-4 text-amber-200" />
          {SITE_CONFIG.screenshotLabel}
        </button>
        <p className="mt-2 text-[11px] font-light text-amber-50/45">Giao diện sẽ ẩn 5 giây để chụp trọn khoảnh khắc ✨</p>
      </div>
    </motion.div>
  );
}
