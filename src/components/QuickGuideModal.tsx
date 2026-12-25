import { motion } from 'framer-motion';
import { Heart, Sparkles, Volume2, X } from 'lucide-react';

interface Props {
  onClose: () => void;
}

const STEPS = [
  {
    num: '1',
    title: 'Mở 6 mảnh ký ức (01 → 06):',
    body: 'Chạm từng ngôi sao sáng trên cây thông để đọc từng trang ngắn & xem ảnh',
    note: '(xong mảnh trước mới sáng mảnh sau).',
  },
  {
    num: '2',
    title: 'Bật nhạc đúng vibe:',
    body: "Chạm nút loa góc phải để nghe 'để dành cho em' — tới đoạn cuối sẽ có khúc tâm sự hay nhất nha.",
  },
  {
    num: '3',
    title: 'Biến hình Trái Tim 3D:',
    body: 'Đọc xong 6/6 thì bấm nút Trái Tim bên dưới; chạm vào ảnh giữa trái tim để đổi qua 5 tấm của bà.',
  },
  {
    num: '4',
    title: 'Hai góc nhỏ bên dưới:',
    body: 'Đừng quên mở Hộp khi bà mệt và Lời Nguyện Giáng Sinh',
    note: '(mấy cụm tô hồng là chỗ tui nhấn riêng cho bà đó).',
  },
];

/**
 * First-visit concise Quick Guide Modal on 100% opaque cream-blush stationery paper.
 * Auto-shown once after Hold-to-Ignite, reopenable anytime via the top-right `?` button.
 */
export default function QuickGuideModal({ onClose }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06030a]/76 p-3.5 backdrop-blur-md sm:p-5"
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 14, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        onClick={(e) => e.stopPropagation()}
        style={{ background: 'linear-gradient(160deg, #FFF9F5 0%, #FFF2F6 100%)' }}
        className="stationery-paper atelier-scroll relative max-h-[88vh] w-full max-w-md overflow-y-auto rounded-[26px] p-3.5 sm:p-4"
      >
        <div className="stationery-inner-frame relative rounded-[20px] p-4 sm:p-5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hướng dẫn"
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-[#DAA5B9]/60 bg-white text-[#6B4756] shadow-sm transition hover:bg-[#FFF0F5] hover:text-[#831843]"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>

          <div className="flex items-center gap-2.5 pr-8">
            <img
              src="/stickers/sticker-camera-cat.png"
              alt="Mèo hướng dẫn"
              draggable={false}
              className="animate-sticker-bob h-12 w-12 shrink-0 object-contain drop-shadow-[0_6px_12px_rgba(131,24,67,0.2)]"
            />
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#831843] border border-[#F2C3D5]">
                <Sparkles className="h-3 w-3 text-[#D96B96]" strokeWidth={1.9} />
                Mẹo nhỏ cho người đẹp
              </span>
              <h2 className="mt-1 font-display text-lg font-bold text-[#831843] sm:text-xl">
                Cách khám phá góc Noel này
              </h2>
            </div>
          </div>

          <ol className="mt-3.5 space-y-2.5">
            {STEPS.map((s) => (
              <li
                key={s.num}
                className="flex items-start gap-2.5 rounded-2xl border border-[#F3C5D8] bg-white px-3.5 py-2.5 text-left shadow-[0_6px_16px_-12px_rgba(131,24,67,0.16)]"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#D95B8F] to-[#E99BB6] text-[11px] font-bold text-white shadow-sm">
                  {s.num}
                </span>
                <p className="text-[12.5px] leading-[1.6] text-[#3B1E2A] sm:text-[13px]">
                  <strong className="font-semibold text-[#831843]">{s.title}</strong>{' '}
                  {s.body}{' '}
                  {s.note && <em className="text-[#6B4756]">{s.note}</em>}
                </p>
              </li>
            ))}
          </ol>

          <div className="mt-3 flex items-center justify-center gap-3 text-[11px] font-medium text-[#6B4756]">
            <span className="inline-flex items-center gap-1">
              <Volume2 className="h-3.5 w-3.5 text-[#C84B7F]" />
              Nhạc đồng bộ
            </span>
            <span>•</span>
            <span className="inline-flex items-center gap-1">
              <Heart className="h-3.5 w-3.5 text-[#C84B7F]" />
              Mở lại bằng nút ? góc trên
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#C84B7F] via-[#DF6898] to-[#E589AC] px-5 py-3 text-xs font-semibold text-white shadow-[0_10px_24px_-8px_rgba(200,75,127,0.62)] transition hover:brightness-105 active:scale-[0.98] sm:text-sm"
          >
            <span>Oke, hiểu rồi nè 🫶</span>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
