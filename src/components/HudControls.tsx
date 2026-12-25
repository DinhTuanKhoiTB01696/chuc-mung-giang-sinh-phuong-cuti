import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Camera, Check, Heart, Lock, Sparkles, Ticket, Volume2, VolumeX } from 'lucide-react';
import { MEMORY_CHAPTERS, SITE_CONFIG } from '../data/content';

interface Props {
  visible: boolean;
  unlockedUpTo: number;
  completedIds: Set<number>;
  muted: boolean;
  onToggleMute: () => void;
  onCleanView: () => void;
  onOpenComfort: () => void;
  onOpenWealth: () => void;
  onSelectChapter: (chapterId: number) => void;
  onOpenFinale: () => void;
}

/**
 * Minimalist Frosted Pink-Glass HUD:
 * - Top-right: Mute/Unmute + Chụp màn hình (hides UI for 5s)
 * - Bottom dock: Hộp khi bà mệt | Vía Giàu 2026 | Mảnh ký ức (X/6)
 *   (Strictly enforces sequential unlock — locked chapters cannot be skipped to!)
 */
export default function HudControls({
  visible,
  unlockedUpTo,
  completedIds,
  muted,
  onToggleMute,
  onCleanView,
  onOpenComfort,
  onOpenWealth,
  onSelectChapter,
  onOpenFinale,
}: Props) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const allCompleted = completedIds.size >= MEMORY_CHAPTERS.length;

  return (
    <AnimatePresence>
      {visible && (
        <>
          {/* Top bar */}
          <motion.header
            key="hud-top"
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.4 }}
            className="safe-top pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-4 sm:px-6"
          >
            <div className="pink-glass pointer-events-auto flex items-center gap-2 rounded-full px-3.5 py-2">
              <span className="h-2 w-2 rounded-full bg-blush-300 shadow-[0_0_10px_#ff9ec2]" />
              <div className="leading-none">
                <p className="font-display text-xs font-semibold text-blush-50 sm:text-sm">
                  {SITE_CONFIG.recipientName}
                </p>
                <p className="mt-0.5 text-[10px] tracking-[0.16em] text-champagne/80">{SITE_CONFIG.introEyebrow}</p>
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={onCleanView}
                title="Chụp màn hình (ẩn giao diện 5s)"
                aria-label="Chụp màn hình"
                className="pink-glass flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-blush-50/90 transition hover:border-blush-200/50 hover:text-white active:scale-95"
              >
                <Camera className="h-4 w-4 text-blush-200" strokeWidth={1.6} />
                <span className="hidden sm:inline">Chụp màn hình</span>
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                className="pink-glass flex h-9 w-9 items-center justify-center rounded-full text-blush-50/90 transition hover:border-blush-200/50 hover:text-white active:scale-95"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-blush-300/80" strokeWidth={1.6} />
                ) : (
                  <Volume2 className="h-4 w-4 text-champagne" strokeWidth={1.6} />
                )}
              </button>
            </div>
          </motion.header>

          {/* Sequential Chapters Popover (no skip-ahead!) */}
          <AnimatePresence>
            {drawerOpen && (
              <motion.div
                key="chapter-drawer"
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.96 }}
                transition={{ duration: 0.24 }}
                className="fixed inset-x-0 bottom-24 z-30 flex justify-center px-4"
              >
                <div className="pink-glass-strong w-full max-w-md rounded-3xl p-4">
                  <div className="mb-3 flex items-center justify-between px-1">
                    <p className="text-xs font-semibold tracking-wide text-blush-100">
                      Hành trình 6 mảnh ký ức ({completedIds.size}/{MEMORY_CHAPTERS.length})
                    </p>
                    <span className="text-[11px] text-champagne/80">Mở lần lượt 1 → 6</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {MEMORY_CHAPTERS.map((ch) => {
                      const unlocked = ch.id <= unlockedUpTo;
                      const done = completedIds.has(ch.id);
                      const current = ch.id === unlockedUpTo && !done;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => {
                            if (unlocked) setDrawerOpen(false);
                            onSelectChapter(ch.id);
                          }}
                          className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-left text-xs transition ${
                            !unlocked
                              ? 'border-white/10 bg-white/[0.03] text-blush-100/40'
                              : current
                                ? 'border-champagne/60 bg-gradient-to-r from-blush-400/25 to-champagne/20 text-white shadow-[0_0_16px_-4px_rgba(255,158,194,0.5)]'
                                : 'border-blush-200/25 bg-white/[0.07] text-blush-50 hover:bg-white/[0.12]'
                          }`}
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/25">
                            {!unlocked ? (
                              <Lock className="h-3 w-3 opacity-65" strokeWidth={1.8} />
                            ) : done ? (
                              <Check className="h-3.5 w-3.5 text-champagne" strokeWidth={2.2} />
                            ) : (
                              <Sparkles className="h-3.5 w-3.5 text-blush-300" strokeWidth={1.8} />
                            )}
                          </span>
                          <span className="truncate font-medium">{ch.orbLabel}</span>
                        </button>
                      );
                    })}
                  </div>

                  {allCompleted && (
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        onOpenFinale();
                      }}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blush-400/80 to-[#e8a0b0]/85 py-2.5 text-xs font-semibold text-white transition hover:brightness-110"
                    >
                      <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} />
                      <span>Mở lại bất ngờ cuối cùng 💗</span>
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Frosted Pink-Glass Dock */}
          <motion.nav
            key="hud-bottom"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.4 }}
            aria-label="Thanh điều khiển chính"
            className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3"
          >
            <div className="pink-glass pointer-events-auto flex items-center gap-1 rounded-[24px] p-1.5 sm:gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenComfort();
                }}
                className="dock-btn"
              >
                <Heart className="h-4 w-4 text-blush-300" strokeWidth={1.65} />
                <span>Hộp khi bà mệt</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenWealth();
                }}
                className="dock-btn"
              >
                <Ticket className="h-4 w-4 text-champagne" strokeWidth={1.65} />
                <span>Vía Giàu 2026</span>
              </button>

              <button
                type="button"
                onClick={() => setDrawerOpen((o) => !o)}
                className={`dock-btn ${drawerOpen ? 'dock-btn--active' : ''}`}
              >
                <BookOpen className="h-4 w-4 text-blush-200" strokeWidth={1.65} />
                <span>
                  Mảnh ký ức ({completedIds.size}/{MEMORY_CHAPTERS.length})
                </span>
              </button>
            </div>
          </motion.nav>
        </>
      )}
    </AnimatePresence>
  );
}
