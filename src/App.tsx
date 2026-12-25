import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Scene3D, { type Stage } from './components/Scene3D';
import type { TreeShape } from './components/RealisticPinkTree';
import IntroScreen from './components/IntroScreen';
import HudControls from './components/HudControls';
import LetterModal from './components/LetterModal';
import ComfortBoxModal from './components/ComfortBoxModal';
import ChristmasPrayerModal from './components/ChristmasPrayerModal';
import QuickGuideModal from './components/QuickGuideModal';
import FinaleOverlay from './components/FinaleOverlay';
import { HEART_CENTER_PHOTOS, HEART_ORBIT_PHOTOS, MEMORY_CHAPTERS } from './data/content';
import { audioManager, switchToOutroMoment } from './utils/audioManager';
import { idlePreloadImages, preloadImages } from './utils/imagePreloader';

const GUIDE_SEEN_KEY = 'phuong_v7_guide_seen';

/**
 * Luxury Pink Atelier 3D Christmas Tree & IG Flipbook for Nguyễn Mỹ Phương.
 * - Strict sequential unlocking (1 -> 2 -> 3 -> 4 -> 5 -> 6)
 * - Smooth 3D morphing between Frosted Pink Tree and Giant Glowing Beating Heart
 */
export default function App() {
  const [isMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);
  const [stage, setStage] = useState<Stage>('intro');
  const [shape, setShape] = useState<TreeShape>('tree');

  // Strict sequential unlock state: only Chapter #1 is unlocked at the start
  const [unlockedUpTo, setUnlockedUpTo] = useState<number>(1);
  const [completedIds, setCompletedIds] = useState<Set<number>>(() => new Set());
  const [activeChapterId, setActiveChapterId] = useState<number | null>(null);

  const [showComfort, setShowComfort] = useState(false);
  const [showPrayer, setShowPrayer] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showFinale, setShowFinale] = useState(false);

  const [muted, setMuted] = useState(() => audioManager.isMuted());
  const [cleanView, setCleanView] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [showEntryHint, setShowEntryHint] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const cleanTimerRef = useRef<number>();
  const toastTimerRef = useRef<number>();

  useEffect(() => audioManager.subscribe(setMuted), []);

  // Preload Chapter 1 & 2 immediately on entry, then idle-preload Chapters 3-6 + 3D Heart portraits
  useEffect(() => {
    const priorityUrls = MEMORY_CHAPTERS.slice(0, 2).flatMap((ch) => [
      ch.coverImage,
      ...ch.slides.flatMap((s) => [s.image, s.sticker]),
    ]);
    preloadImages(priorityUrls);

    const secondaryUrls = [
      ...MEMORY_CHAPTERS.slice(2).flatMap((ch) => [
        ch.coverImage,
        ...ch.slides.flatMap((s) => [s.image, s.sticker]),
      ]),
      ...HEART_CENTER_PHOTOS,
      ...HEART_ORBIT_PHOTOS,
    ];
    return idlePreloadImages(secondaryUrls, 3, 280);
  }, []);

  useEffect(() => {
    if (stage !== 'atelier') return;

    let alreadySeen = false;
    try {
      alreadySeen = window.localStorage.getItem(GUIDE_SEEN_KEY) === '1';
    } catch {
      /* private browsing fallback */
    }

    // Show quick guide once right after camera fly-in completes
    const guideTimer = !alreadySeen
      ? window.setTimeout(() => setShowGuide(true), 2850)
      : undefined;

    const t1 = window.setTimeout(() => setShowEntryHint(true), 2900);
    const t2 = window.setTimeout(() => setShowEntryHint(false), 10500);
    return () => {
      if (guideTimer !== undefined) window.clearTimeout(guideTimer);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [stage]);

  const handleCloseGuide = useCallback(() => {
    setShowGuide(false);
    try {
      window.localStorage.setItem(GUIDE_SEEN_KEY, '1');
    } catch {
      /* noop */
    }
  }, []);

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

  const handleChangeShape = useCallback((nextShape: TreeShape) => {
    setShape((prev) => {
      if (prev === nextShape) return prev;
      if (nextShape === 'heart') {
        setBurstKey((k) => k + 1);
        switchToOutroMoment();
      }
      return nextShape;
    });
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
      setShowPrayer(false);
      setShowGuide(false);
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

  const handleCleanView = useCallback((seconds = 5) => {
    setCleanView(true);
    window.clearTimeout(cleanTimerRef.current);
    cleanTimerRef.current = window.setTimeout(() => setCleanView(false), seconds * 1000);
  }, []);

  const triggerCelebrate = useCallback(() => {
    setBurstKey((k) => k + 1);
  }, []);

  const handleAcceptAndMorphHeart = useCallback(() => {
    setShape('heart');
    setBurstKey((k) => k + 1);
    switchToOutroMoment();
  }, []);

  const handleShowGlowingHeart = useCallback(() => {
    setShowFinale(false);
    setShape('heart');
    setBurstKey((k) => k + 1);
    switchToOutroMoment();
    handleCleanView(6);
  }, [handleCleanView]);

  const activeChapter =
    activeChapterId !== null ? MEMORY_CHAPTERS.find((c) => c.id === activeChapterId) ?? null : null;
  const nextChapterFirstImage =
    activeChapter !== null
      ? MEMORY_CHAPTERS.find((c) => c.id === activeChapter.id + 1)?.slides[0]?.image
      : undefined;
  const anyModalOpen = activeChapter !== null || showComfort || showPrayer || showGuide || showFinale;
  const hudVisible = stage === 'atelier' && !cleanView && !anyModalOpen;

  return (
    <main className="fixed inset-0 select-none overflow-hidden">
      <Scene3D
        stage={stage}
        shape={shape}
        isMobile={isMobile}
        unlockedUpTo={unlockedUpTo}
        completedIds={completedIds}
        paused={anyModalOpen}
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

      {/* Minimalist Frosted Pink-Glass HUD + [ Cây Thông | Trái Tim ] Switcher */}
      <HudControls
        visible={hudVisible}
        shape={shape}
        onChangeShape={handleChangeShape}
        unlockedUpTo={unlockedUpTo}
        completedIds={completedIds}
        muted={muted}
        onToggleMute={() => audioManager.toggleMute()}
        onCleanView={() => handleCleanView(5)}
        onOpenGuide={() => setShowGuide(true)}
        onOpenComfort={() => setShowComfort(true)}
        onOpenPrayer={() => setShowPrayer(true)}
        onSelectChapter={handleSelectChapter}
        onOpenFinale={() => setShowFinale(true)}
      />

      {/* Gentle Entry Hint */}
      <AnimatePresence>
        {showEntryHint && hudVisible && shape === 'tree' && completedIds.size === 0 && (
          <motion.div
            key="entry-hint"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.6 }}
            className="pointer-events-none fixed inset-x-0 bottom-[118px] z-30 flex justify-center px-5"
          >
            <p className="pink-glass animate-floaty rounded-full px-4 py-2 text-center text-xs font-medium text-[#FCE7F3]">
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
            <div className="pink-glass-strong rounded-full px-4 py-2.5 text-center text-xs font-semibold text-[#FCE7F3] shadow-xl sm:text-sm">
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
            nextChapterFirstImage={nextChapterFirstImage}
            onClose={() => setActiveChapterId(null)}
            onCompleteChapter={handleCompleteChapter}
          />
        )}
      </AnimatePresence>

      {/* Hộp "Mở khi bà thấy mệt / tự ti" */}
      <AnimatePresence>
        {showComfort && <ComfortBoxModal key="comfort-modal" onClose={() => setShowComfort(false)} />}
      </AnimatePresence>

      {/* Lời Nguyện Giáng Sinh (tinh thần Công giáo) */}
      <AnimatePresence>
        {showPrayer && (
          <ChristmasPrayerModal
            key="prayer-modal"
            onClose={() => setShowPrayer(false)}
            onBlessBurst={triggerCelebrate}
          />
        )}
      </AnimatePresence>

      {/* Hướng dẫn nhanh (tự hiện 1 lần sau Hold-to-Ignite, mở lại bằng nút ? góc trên) */}
      <AnimatePresence>
        {showGuide && <QuickGuideModal key="guide-modal" onClose={handleCloseGuide} />}
      </AnimatePresence>

      {/* Dual Grand Finale Overlay */}
      <AnimatePresence>
        {showFinale && (
          <FinaleOverlay
            key="finale-overlay"
            onAcceptAndMorphHeart={handleAcceptAndMorphHeart}
            onShowGlowingHeart={handleShowGlowingHeart}
            onOpenComfort={() => {
              setShowFinale(false);
              setShowComfort(true);
            }}
            onOpenPrayer={() => {
              setShowFinale(false);
              setShowPrayer(true);
            }}
            onClose={() => setShowFinale(false)}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
