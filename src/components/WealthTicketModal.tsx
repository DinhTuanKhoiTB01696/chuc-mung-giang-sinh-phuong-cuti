import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Sparkles, X } from 'lucide-react';
import { WEALTH_TICKET } from '../data/content';

interface Props {
  onClose: () => void;
  onClaimBurst: () => void;
}

/** Luxury Blush-Gold Ticket: "Bùa Vía Giàu 2026" */
export default function WealthTicketModal({ onClose, onClaimBurst }: Props) {
  const [claimed, setClaimed] = useState(false);

  const handleClaim = () => {
    setClaimed(true);
    onClaimBurst();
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06030a]/75 p-4 backdrop-blur-md"
    >
      <motion.div
        initial={{ opacity: 0, y: 22, scale: 0.94, rotate: -1 }}
        animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
        exit={{ opacity: 0, y: 16, scale: 0.94 }}
        transition={{ type: 'spring', stiffness: 270, damping: 24 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-[28px] border-2 border-champagne/75 bg-gradient-to-br from-[#fff8f4] via-[#fdf0ea] to-[#fae3e9] p-6 text-espresso shadow-[0_28px_70px_-14px_rgba(0,0,0,0.85),0_0_50px_-10px_rgba(245,210,147,0.45)] sm:p-7"
      >
        {/* Subtle gold corner ornament border */}
        <div className="pointer-events-none absolute inset-2.5 rounded-[20px] border border-dashed border-champagne/80" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng Bùa Vía Giàu"
          className="absolute right-5 top-5 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-espresso/15 bg-white/85 text-espresso/75 transition hover:bg-blush-50"
        >
          <X className="h-4 w-4" strokeWidth={1.9} />
        </button>

        <div className="relative z-10 flex flex-col items-center text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-800">
            <Sparkles className="h-3.5 w-3.5 text-amber-600" strokeWidth={1.9} />
            VIP • Phiên bản giới hạn
          </span>

          <img
            src="/stickers/sticker-bouquet-cat.png"
            alt="Mèo ôm bó hoa chúc giàu"
            draggable={false}
            className="animate-sticker-bob mt-3 h-24 w-24 object-contain drop-shadow-[0_10px_18px_rgba(226,82,135,0.28)]"
          />

          <h2 className="mt-2 font-display text-2xl font-bold text-espresso sm:text-3xl">
            {WEALTH_TICKET.title}
          </h2>
          <p className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-blush-500">
            {WEALTH_TICKET.subtitle}
          </p>

          <div className="my-4 w-full border-t border-dashed border-blush-300/70" />

          <p className="text-sm leading-relaxed text-espresso/90 sm:text-[15px]">
            {WEALTH_TICKET.message}
          </p>

          <button
            type="button"
            onClick={handleClaim}
            className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold shadow-md transition active:scale-[0.98] ${
              claimed
                ? 'bg-emerald-600 text-white shadow-emerald-600/30'
                : 'bg-gradient-to-r from-[#d99b43] via-[#e8a0b0] to-[#e25287] text-white shadow-blush-400/40 hover:brightness-105'
            }`}
          >
            {claimed ? (
              <>
                <Check className="h-4 w-4" strokeWidth={2.4} />
                <span>Đã nhận vía giàu 2026 rồi nha 💸💗</span>
              </>
            ) : (
              <span>Nhấn nhận vía giàu ngay 💸💗</span>
            )}
          </button>

          <p className="mt-4 text-[11px] font-medium text-espresso/55">{WEALTH_TICKET.footer}</p>
        </div>
      </motion.div>
    </motion.div>
  );
}
