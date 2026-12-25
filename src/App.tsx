import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Scene3D, { type Stage } from './components/Scene3D';
import IntroScreen from './components/IntroScreen';
import HudControls from './components/HudControls';
import LetterModal from './components/LetterModal';
import ComfortBoxModal from './components/ComfortBoxModal';
import WealthTicketModal from './components/WealthTicketModal';
import FinaleOverlay from './components/FinaleOverlay';
import { MEMORY_CHAPTERS } from './data/content';
import { audioManager } from './utils/audioManager';

/**
 * Luxury Pink Atelier 3D Christmas Tree & IG Flipbook for Nguyễn Mỹ Phương.
 * Enforces strict sequential unlocking (1 -> 2 -> 3 -> 4 -> 5 -> 6).
 */
export default function App() {
  const [isMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);
  const [stage, setStage] = useState<Stage>('intro');

  // Strict sequential unlock state: only Chapter #1 is unlocked at the start
  const [unlockedUpTo, setUnlockedUpTo] = useState<number>(1);
  const [completedIds, setCompletedIds] = useState<Set<number>>(() => new Set());
  const [activeChapterId, setActiveChapterId] = useState<number | null>(null);

  const [showComfort, setShowComfort] = useState(false);
  const [showWealth, setShowWealth] = useState(false);
  const [showFinale, setShowFinale] = useState(false);

  const [muted, setMuted] = useState(false);
  const [cleanView, setCleanView] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [showEntryHint, setShowEntryHint] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const cleanTimerRef = useRef<number>();
  const toastTimerRef = useRef<number>();

  useEffect(() => audioManager.subscribe(setMuted), []);

  // Show gentle pointer hint right after camera fly-in
  useEffect(() => {
    if (stage !== 'atelier') return;
    const t1 = window.setTimeout(() => setShowEntryHint(true), 2900);
    const t2 = window.setTimeout(() => setShowEntryHint(false), 10500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [stage]);

  useEffect(() => {
    return () => {
      window.clearTimeout(cleanTimerRef.current);
      window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const triggerToast = useCallback((message: string, duration = 2600) => {
    setToast(message);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), duration);
  }, []);

  const handleSelectChapter = useCallback(
    (chapterId: number) => {
      setShowEntryHint(false);
      // STRICT sequential unlock check
      if (chapterId > unlockedUpTo) {
        triggerToast('Mở mảnh trước đã nha bà ơi 🫣');
        try {
          navigator.vibrate?.([18, 30, 18]);
        } catch {
          /* noop */
        }
        return;
      }
      setShowComfort(false);
      setShowWealth(false);
      setShowFinale(false);
      setActiveChapterId(chapterId);
    },
    [unlockedUpTo, triggerToast],
  );

  const handleCompleteChapter = useCallback(
    (chapterId: number) => {
      setCompletedIds((prev) => {
        if (prev.has(chapterId)) return prev;
        const next = new Set(prev);
        next.add(chapterId);
        return next;
      });

      if (chapterId < MEMORY_CHAPTERS.length) {
        const nextId = chapterId + 1;
        setUnlockedUpTo((prev) => Math.max(prev, nextId));
        setActiveChapterId(nextId);
        triggerToast(`Đã mở khóa mảnh số 0${nextId} ✨`, 2200);
      } else {
        setActiveChapterId(null);
        setBurstKey((k) => k + 1);
        setShowFinale(true);
        try {
          navigator.vibrate?.([30, 50, 30, 50, 90]);
        } catch {
          /* noop */
        }
      }
    },
    [triggerToast],
  );

  const handleCleanView = useCallback(() => {
    setCleanView(true);
    window.clearTimeout(cleanTimerRef.current);
    cleanTimerRef.current = window.setTimeout(() => setCleanView(false), 5000);
  }, []);

  const triggerCelebrate = useCallback(() => {
    setBurstKey((k) => k + 1);
  }, []);

  const activeChapter = activeChapterId !== null ? MEMORY_CHAPTERS.find((c) => c.id === activeChapterId) ?? null : null;
  const anyModalOpen = activeChapter !== null || showComfort || showWealth || showFinale;
  const hudVisible = stage === 'atelier' && !cleanView && !anyModalOpen;

  return (
    <main className="fixed inset-0 select-none overflow-hidden">
      <Scene3D
        stage={stage}
        isMobile={isMobile}
        unlockedUpTo={unlockedUpTo}
        completedIds={completedIds}
        modalOpen={anyModalOpen}
        cleanView={cleanView}
        burstKey={burstKey}
        onChapterSelect={handleSelectChapter}
      />

      {/* Intro Screen */}
      <AnimatePresence>
        {stage === 'intro' && (
          <IntroScreen
            key="intro"
            onIgnite={() => {
              setStage('atelier');
              setBurstKey((k) => k + 1);
            }}
          />
        )}
      </AnimatePresence>

      {/* Minimalist Frosted Pink-Glass HUD */}
      <HudControls
        visible={hudVisible}
        unlockedUpTo={unlockedUpTo}
        completedIds={completedIds}
        muted={muted}
        onToggleMute={() => audioManager.toggleMute()}
        onCleanView={handleCleanView}
        onOpenComfort={() => setShowComfort(true)}
        onOpenWealth={() => setShowWealth(true)}
        onSelectChapter={handleSelectChapter}
        onOpenFinale={() => setShowFinale(true)}
      />

      {/* Gentle Entry Hint */}
      <AnimatePresence>
        {showEntryHint && hudVisible && completedIds.size === 0 && (
          <motion.div
            key="entry-hint"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.6 }}
            className="pointer-events-none fixed inset-x-0 bottom-24 z-30 flex justify-center px-5"
          >
            <p className="pink-glass animate-floaty rounded-full px-4 py-2 text-center text-xs font-medium text-blush-50/95">
              Chạm vào tấm Polaroid 01 đang phát sáng trên cây thông nha người đẹp 🎀
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Playful Lock / Unlock Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast}
            initial={{ opacity: 0, y: -16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            className="pointer-events-none fixed inset-x-0 top-20 z-[70] flex justify-center px-4"
          >
            <div className="pink-glass-strong rounded-full px-4 py-2.5 text-center text-xs font-semibold text-blush-50 shadow-xl sm:text-sm">
              {toast}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* IG Post + 3D Book-Flip Modal */}
      <AnimatePresence>
        {activeChapter && (
          <LetterModal
            key="letter-modal"
            chapter={activeChapter}
            totalChapters={MEMORY_CHAPTERS.length}
            onClose={() => setActiveChapterId(null)}
            onCompleteChapter={handleCompleteChapter}
          />
        )}
      </AnimatePresence>

      {/* Hộp "Mở khi bà thấy mệt / tự ti" */}
      <AnimatePresence>
        {showComfort && <ComfortBoxModal key="comfort-modal" onClose={() => setShowComfort(false)} />}
      </AnimatePresence>

      {/* Bùa Vía Giàu 2026 */}
      <AnimatePresence>
        {showWealth && (
          <WealthTicketModal
            key="wealth-modal"
            onClose={() => setShowWealth(false)}
            onClaimBurst={triggerCelebrate}
          />
        )}
      </AnimatePresence>

      {/* Dual Grand Finale Overlay */}
      <AnimatePresence>
        {showFinale && (
          <FinaleOverlay
            key="finale-overlay"
            onCelebrate={triggerCelebrate}
            onOpenComfort={() => {
              setShowFinale(false);
              setShowComfort(true);
            }}
            onOpenWealth={() => {
              setShowFinale(false);
              setShowWealth(true);
            }}
            onCleanView={handleCleanView}
            onClose={() => setShowFinale(false)}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
