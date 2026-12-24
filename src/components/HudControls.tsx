import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, VolumeX, Mail } from 'lucide-react';
import { SITE_CONFIG, SHAPE_LABELS } from '../data/content';
import type { ShapeName } from '../utils/particleShapes';

interface Props {
  visible: boolean;
  shape: ShapeName;
  onShape: (s: ShapeName) => void;
  readCount: number;
  total: number;
  muted: boolean;
  onToggleMute: () => void;
  onReadLetters: () => void;
}

const SHAPES: ShapeName[] = ['tree', 'heart', 'galaxy'];

/** Minimal floating header + glass dock. */
export default function HudControls({ visible, shape, onShape, readCount, total, muted, onToggleMute, onReadLetters }: Props) {
  return (
    <AnimatePresence>
      {visible && (
        <>
          <motion.header
            key="hud-top"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}
            className="safe-top pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-3 px-4 sm:px-6"
          >
            <div className="glass pointer-events-auto rounded-2xl px-4 py-2.5">
              <p className="font-display text-[15px] italic leading-tight text-amber-50 glow-text sm:text-lg">
                {SITE_CONFIG.headerGreeting}
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="flex gap-1">
                  {Array.from({ length: total }, (_, i) => (
                    <span
                      key={i}
                      className={`h-1.5 w-4 rounded-full transition-all duration-700 ${i < readCount ? 'bg-gradient-to-r from-amber-200 to-rose-300 shadow-[0_0_8px_rgba(255,215,130,0.9)]' : 'bg-white/15'}`}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-light text-amber-50/70">
                  Đã mở {readCount}/{total} ngôi sao
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Bật nhạc' : 'Tắt nhạc'}
              className="glass pointer-events-auto grid h-11 w-11 shrink-0 place-items-center rounded-full text-amber-50/90 transition hover:text-amber-50"
            >
              {muted ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />}
            </button>
          </motion.header>

          <motion.nav
            key="hud-dock"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1], delay: 0.1 }}
            className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3"
          >
            <div className="glass pointer-events-auto flex items-center gap-1 rounded-[22px] p-1.5">
              {SHAPES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onShape(s)}
                  className={`dock-btn ${shape === s ? 'dock-btn--active' : ''}`}
                  aria-pressed={shape === s}
                >
                  <span className="text-lg leading-none sm:text-base">{SHAPE_LABELS[s].emoji}</span>
                  <span>{SHAPE_LABELS[s].label}</span>
                </button>
              ))}
              <span className="mx-1 h-8 w-px bg-amber-200/20" />
              <button type="button" onClick={onReadLetters} className="dock-btn relative">
                <Mail className="h-[18px] w-[18px] text-rose-200" />
                <span>Đọc thư</span>
                {readCount < total && (
                  <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-rose-400 shadow-[0_0_8px_#ff7aa8]" />
                )}
              </button>
            </div>
          </motion.nav>
        </>
      )}
    </AnimatePresence>
  );
}
