import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Camera, Heart, Sparkles, Ticket, X } from 'lucide-react';
import { SITE_CONFIG } from '../data/content';

interface Props {
  onCelebrate: () => void;
  onOpenComfort: () => void;
  onOpenWealth: () => void;
  onCleanView: () => void;
  onClose: () => void;
}

const DODGE_LABELS = [
  'Từ chối 🐧',
  'Bấm lộn ròi đó 🤡',
  'Đừng bấm cái này mà 😅',
  'Cho tui 1 cơ hội đi mà 🫣',
];

/** Lightweight 2D rose-gold & champagne confetti shower rendered when Phương accepts. */
function RoseGoldConfetti({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const colors = ['#ff9ec2', '#f5d293', '#ffd4e5', '#e8a0b0', '#fff5f8', '#f472a2'];
    const pieces = Array.from({ length: 110 }, () => ({
      x: window.innerWidth * (0.2 + Math.random() * 0.6),
      y: window.innerHeight * 0.48,
      vx: (Math.random() - 0.5) * 13,
      vy: -6 - Math.random() * 11,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 4,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1,
    }));

    let raf = 0;
    const tick = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      let alive = 0;
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28;
        p.vx *= 0.99;
        p.rot += p.vrot;
        p.alpha = Math.max(0, p.alpha - 0.0055);
        if (p.alpha > 0 && p.y < window.innerHeight + 40) {
          alive++;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }
      if (alive > 0) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  if (!active) return null;
  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[60]" />;
}

/**
 * Dual Grand Finale Overlay triggered after finishing Chapter 6.
 * - Zero-pressure warm message inviting Phương to share her honest feelings
 * - Primary button: "Chốt kèo đi chơi tiếp với tui 🫶" -> rose-gold confetti + Chứng nhận kèo hẹn card
 * - Secondary button: "Từ chối 🐧" -> playfully dodges and cycles funny labels
 * - Quick buttons for Hộp "Mở khi bà thấy mệt / tự ti" and Bùa Vía Giàu 2026
 */
export default function FinaleOverlay({
  onCelebrate,
  onOpenComfort,
  onOpenWealth,
  onCleanView,
  onClose,
}: Props) {
  const [accepted, setAccepted] = useState(false);
  const [dodgeCount, setDodgeCount] = useState(0);
  const [dodgeOffset, setDodgeOffset] = useState({ x: 0, y: 0 });

  const handleAccept = () => {
    setAccepted(true);
    onCelebrate();
    try {
      navigator.vibrate?.([30, 50, 30, 50, 90]);
    } catch {
      /* noop */
    }
  };

  const handleDodge = () => {
    const nextCount = dodgeCount + 1;
    setDodgeCount(nextCount);
    const angle = (nextCount * 2.1 + Math.random() * 0.9) % (Math.PI * 2);
    const distX = 56 + Math.random() * 58;
    const distY = 26 + Math.random() * 34;
    setDodgeOffset({
      x: Math.round(Math.cos(angle) * distX),
      y: Math.round(Math.sin(angle) * distY),
    });
  };

  const dodgeLabel = DODGE_LABELS[dodgeCount % DODGE_LABELS.length];

  return (
    <>
      <RoseGoldConfetti active={accepted} />

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#06030a]/76 p-4 backdrop-blur-md"
      >
        <motion.div
          initial={{ opacity: 0, y: 26, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 250, damping: 24 }}
          onClick={(e) => e.stopPropagation()}
          className="stationery-paper paper-grain atelier-scroll relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[28px] p-6 text-center sm:p-8"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp quà cuối"
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-espresso/15 bg-white/80 text-espresso/75 transition hover:bg-blush-50"
          >
            <X className="h-4 w-4" strokeWidth={1.9} />
          </button>

          {!accepted ? (
            <div className="flex flex-col items-center">
              <img
                src="/stickers/sticker-heart-cat.png"
                alt="Mèo thả tim"
                draggable={false}
                className="animate-sticker-bob h-20 w-20 object-contain drop-shadow-[0_10px_18px_rgba(226,82,135,0.28)] sm:h-24 sm:w-24"
              />

              <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-blush-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-blush-500">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} />
                6/6 Mảnh ký ức đã mở khóa
              </span>

              <h2 className="mt-3 font-display text-2xl font-bold leading-snug text-espresso sm:text-3xl">
                Cảm ơn {SITE_CONFIG.recipientName} đã đọc tới đây nha 💗
              </h2>

              <p className="mt-3 max-w-md text-sm leading-relaxed text-espresso/85 sm:text-[15px]">
                Tui làm góc nhỏ màu hồng này chỉ mong mang lại cho bà một buổi Giáng Sinh 25/12/2026 thật vui và dễ
                chịu. Tui không hối hay ép buộc gì đâu — xem xong bà cứ thoải mái kể cho tui nghe cảm nhận thật của
                bà nhé 🫶.
              </p>

              <p className="mt-2.5 text-xs font-medium text-espresso/60">
                Còn bây giờ... cho tui hỏi nhỏ một câu nha người đẹp:
              </p>

              {/* Playful Choice Row */}
              <div className="relative mt-5 flex w-full flex-col items-center justify-center gap-3 py-2 sm:flex-row">
                <button
                  type="button"
                  onClick={handleAccept}
                  className="z-10 w-full rounded-2xl bg-gradient-to-r from-blush-400 via-[#e879a5] to-[#e25287] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_12px_28px_-8px_rgba(226,82,135,0.7)] transition hover:brightness-105 active:scale-[0.98] sm:w-auto"
                >
                  Chốt kèo đi chơi tiếp với tui 🫶
                </button>

                <motion.button
                  type="button"
                  animate={{ x: dodgeOffset.x, y: dodgeOffset.y }}
                  transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                  onMouseEnter={handleDodge}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleDodge();
                  }}
                  onClick={handleDodge}
                  className="rounded-2xl border border-espresso/20 bg-white/85 px-4 py-3 text-xs font-medium text-espresso/75 shadow-sm transition hover:border-blush-300 sm:text-sm"
                >
                  {dodgeLabel}
                </motion.button>
              </div>
            </div>
          ) : (
            /* Shareable "Chứng nhận kèo hẹn" card */
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              className="flex flex-col items-center"
            >
              <div className="relative w-full rounded-[22px] border-2 border-dashed border-blush-300 bg-gradient-to-br from-[#fffaf8] via-[#fff2f6] to-[#fdf3e7] p-5 shadow-inner sm:p-6">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blush-100 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blush-500">
                  <Heart className="h-3 w-3 fill-blush-500" />
                  Chứng nhận kèo hẹn chính thức
                </span>

                <img
                  src="/stickers/sticker-bouquet-cat.png"
                  alt="Mèo ôm hoa chúc mừng chốt kèo"
                  draggable={false}
                  className="animate-sticker-bob mx-auto my-3 h-24 w-24 object-contain drop-shadow-[0_10px_18px_rgba(226,82,135,0.3)]"
                />

                <h3 className="font-display text-2xl font-bold text-espresso">Đã chốt kèo thành công! 🫶</h3>
                <p className="mt-2 text-sm leading-relaxed text-espresso/85">
                  Chứng nhận <span className="pink-highlight font-semibold">{SITE_CONFIG.recipientName}</span> đã gật
                  đầu đi chơi tiếp cùng <span className="font-semibold">{SITE_CONFIG.senderName}</span> (và không được
                  quay xe nha 🤡💗).
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-blush-200/80 pt-3 text-[11px] font-medium text-espresso/65">
                  <span>Ngày cấp: 25 • 12 • 2026</span>
                  <span className="font-script text-base text-blush-500">Hứa chăm sóc bà thật kỹ</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onCleanView();
                }}
                className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-blush-300 bg-blush-50 px-4 py-2.5 text-xs font-semibold text-blush-500 transition hover:bg-blush-100"
              >
                <Camera className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Ẩn giao diện 5s để ngắm cây thông</span>
              </button>
            </motion.div>
          )}

          {/* Quick Bonus Gifts Row */}
          <div className="mt-6 border-t border-espresso/10 pt-4">
            <p className="mb-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-espresso/50">
              Hai món quà nhỏ tui để dành riêng cho bà
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={onOpenComfort}
                className="flex items-center justify-center gap-2 rounded-2xl border border-blush-200 bg-white/85 px-3.5 py-2.5 text-xs font-semibold text-espresso transition hover:border-blush-400 hover:bg-blush-50"
              >
                <Heart className="h-3.5 w-3.5 text-blush-500" strokeWidth={1.9} />
                <span>Hộp khi bà mệt / tự ti</span>
              </button>

              <button
                type="button"
                onClick={onOpenWealth}
                className="flex items-center justify-center gap-2 rounded-2xl border border-amber-300/75 bg-amber-50/75 px-3.5 py-2.5 text-xs font-semibold text-espresso transition hover:border-amber-400 hover:bg-amber-100/70"
              >
                <Ticket className="h-3.5 w-3.5 text-amber-600" strokeWidth={1.9} />
                <span>Bùa Vía Giàu 2026</span>
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </>
  );
}
