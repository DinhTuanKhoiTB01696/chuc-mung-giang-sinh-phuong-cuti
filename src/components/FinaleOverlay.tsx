import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Camera, Heart, Sparkles, X } from 'lucide-react';
import { SITE_CONFIG } from '../data/content';

interface Props {
  onAcceptAndMorphHeart: () => void;
  onShowGlowingHeart: () => void;
  onOpenComfort: () => void;
  onOpenPrayer: () => void;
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
    const pieces = Array.from({ length: 115 }, () => ({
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
 * - 100% opaque warm cream-blush stationery card (#FFF9F5 -> #FFF2F6)
 * - Accepting or pressing "Thắp sáng trái tim đêm Noel ✨" morphs the 3D Pink Tree into a Giant Beating 3D Heart!
 */
export default function FinaleOverlay({
  onAcceptAndMorphHeart,
  onShowGlowingHeart,
  onOpenComfort,
  onOpenPrayer,
  onClose,
}: Props) {
  const [accepted, setAccepted] = useState(false);
  const [dodgeCount, setDodgeCount] = useState(0);
  const [dodgeOffset, setDodgeOffset] = useState({ x: 0, y: 0 });

  const handleAccept = () => {
    setAccepted(true);
    onAcceptAndMorphHeart();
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
    const distY = 24 + Math.random() * 32;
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
        className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-[#06030a]/78 p-4 backdrop-blur-md"
      >
        <motion.div
          initial={{ opacity: 0, y: 26, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 250, damping: 24 }}
          onClick={(e) => e.stopPropagation()}
          style={{ background: 'linear-gradient(160deg, #FFF9F5 0%, #FFF2F6 100%)' }}
          className="stationery-paper atelier-scroll relative max-h-[82vh] w-full max-w-lg overflow-y-auto rounded-[28px] p-4 text-center sm:p-5"
        >
          <div className="stationery-inner-frame relative rounded-[22px] p-5 sm:p-6">
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hộp quà cuối"
              className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full border border-[#DAA5B9]/60 bg-white text-[#6B4756] shadow-sm transition hover:bg-[#FFF0F5] hover:text-[#831843]"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>

            {!accepted ? (
              <div className="flex flex-col items-center">
                <img
                  src="/stickers/sticker-heart-cat.png"
                  alt="Mèo thả tim"
                  draggable={false}
                  className="animate-sticker-bob h-20 w-20 object-contain drop-shadow-[0_10px_18px_rgba(131,24,67,0.22)] sm:h-24 sm:w-24"
                />

                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#F2C3D5] bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#831843]">
                  <Sparkles className="h-3.5 w-3.5 text-[#D96B96]" strokeWidth={1.9} />
                  6/6 Mảnh ký ức đã mở khóa
                </span>

                <h2 className="mt-3 font-display text-2xl font-bold leading-snug text-[#831843] sm:text-3xl">
                  Cảm ơn {SITE_CONFIG.recipientName} đã đọc tới đây nha 💗
                </h2>

                <p className="mt-3 max-w-md text-sm leading-relaxed text-[#3B1E2A] sm:text-[15px]">
                  Tui làm góc nhỏ màu hồng này chỉ mong mang lại cho bà một buổi Giáng Sinh 25/12/2026 thật vui và dễ
                  chịu. Tui không hối hay ép buộc gì đâu — xem xong bà cứ thoải mái kể cho tui nghe cảm nhận thật của
                  bà nhé 🫶.
                </p>

                <p className="mt-2.5 text-xs font-semibold text-[#6B4756]">
                  Còn bây giờ... cho tui hỏi nhỏ một câu nha người đẹp:
                </p>

                {/* Playful Choice Row */}
                <div className="relative mt-4 flex w-full flex-col items-center justify-center gap-3 py-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleAccept}
                    className="z-10 w-full rounded-2xl bg-gradient-to-r from-[#C84B7F] via-[#DF6898] to-[#E589AC] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_12px_28px_-8px_rgba(200,75,127,0.68)] transition hover:brightness-105 active:scale-[0.98] sm:w-auto"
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
                    className="rounded-2xl border border-[#DFB5C6] bg-white px-4 py-3 text-xs font-semibold text-[#6B4756] shadow-sm transition hover:border-[#C84B7F] sm:text-sm"
                  >
                    {dodgeLabel}
                  </motion.button>
                </div>

                {/* Direct button to morph into Giant 3D Glowing Heart */}
                <button
                  type="button"
                  onClick={onShowGlowingHeart}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#831843] underline decoration-[#E59CB8] underline-offset-4 transition hover:text-[#C84B7F]"
                >
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={1.9} />
                  <span>Hoặc thắp sáng trái tim 3D đêm Noel ngay ✨</span>
                </button>
              </div>
            ) : (
              /* Shareable "Chứng nhận kèo hẹn" card */
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                className="flex flex-col items-center"
              >
                <div className="relative w-full rounded-[22px] border-2 border-dashed border-[#E69AB8] bg-white p-5 shadow-[0_10px_28px_-14px_rgba(131,24,67,0.22)] sm:p-6">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0F6] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#831843]">
                    <Heart className="h-3 w-3 fill-[#C84B7F] text-[#C84B7F]" />
                    Chứng nhận kèo hẹn chính thức
                  </span>

                  <img
                    src="/stickers/sticker-bouquet-cat.png"
                    alt="Mèo ôm hoa chúc mừng chốt kèo"
                    draggable={false}
                    className="animate-sticker-bob mx-auto my-3 h-24 w-24 object-contain drop-shadow-[0_10px_18px_rgba(131,24,67,0.25)]"
                  />

                  <h3 className="font-display text-2xl font-bold text-[#831843]">Đã chốt kèo thành công! 🫶</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#3B1E2A]">
                    Chứng nhận <span className="marker-pink">{SITE_CONFIG.recipientName}</span> đã gật đầu đi chơi tiếp
                    cùng <span className="font-semibold text-[#831843]">{SITE_CONFIG.senderName}</span> (và không được
                    quay xe nha 🤡💗).
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-[#F2D1DF] pt-3 text-[11px] font-semibold text-[#6B4756]">
                    <span>Ngày cấp: 25 • 12 • 2026</span>
                    <span className="font-script text-lg text-[#831843]">Hứa chăm sóc bà thật kỹ</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onShowGlowingHeart}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#C84B7F] via-[#DF6898] to-[#E589AC] px-5 py-3 text-xs font-semibold text-white shadow-[0_10px_24px_-8px_rgba(200,75,127,0.65)] transition hover:brightness-105 sm:text-sm"
                >
                  <Camera className="h-4 w-4" strokeWidth={2} />
                  <span>Thắp sáng trái tim 3D đêm Noel ✨ (ngắm & quay màn hình)</span>
                </button>
              </motion.div>
            )}
          </div>
        </motion.div>

        {/* Bottom quick-gift bar on dark 3D backdrop: bright #FCE7F3 text for crisp legibility */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex w-full max-w-lg flex-col items-center gap-2.5 px-1"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FCE7F3] drop-shadow">
            Hai món quà nhỏ tui để dành riêng cho bà
          </p>
          <div className="grid w-full grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenComfort}
              className="pink-glass flex items-center justify-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-semibold text-[#FCE7F3] transition hover:border-blush-200/60 hover:text-white"
            >
              <Heart className="h-3.5 w-3.5 text-blush-300" strokeWidth={1.9} />
              <span>Hộp khi bà mệt / tự ti</span>
            </button>

            <button
              type="button"
              onClick={onOpenPrayer}
              className="pink-glass flex items-center justify-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-semibold text-[#FCE7F3] transition hover:border-champagne/60 hover:text-white"
            >
              <Sparkles className="h-3.5 w-3.5 text-champagne" strokeWidth={1.9} />
              <span>Lời Nguyện Giáng Sinh</span>
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}
