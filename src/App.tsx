import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Scene3D, { type Stage } from './components/Scene3D';
import IntroScreen from './components/IntroScreen';
import HudControls from './components/HudControls';
import LetterModal from './components/LetterModal';
import FinaleOverlay from './components/FinaleOverlay';
import { MEMORY_LETTERS, SITE_CONFIG } from './data/content';
import { audioManager } from './utils/audioManager';
import type { ShapeName } from './utils/particleShapes';

/**
 * Stage orchestration: INTRO -> UNIVERSE -> FINALE
 * (the finale is the universe morphed into a heart + celebration overlay)
 */
export default function App() {
  const [isMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);
  const [stage, setStage] = useState<Stage>('intro');
  const [shape, setShape] = useState<ShapeName>('tree');
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [readIds, setReadIds] = useState<Set<number>>(() => new Set());
  const [muted, setMuted] = useState(false);
  const [showFinale, setShowFinale] = useState(false);
  const [cleanView, setCleanView] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const cleanTimer = useRef<number>();

  useEffect(() => audioManager.subscribe(setMuted), []);

  // gentle hint after the camera fly-in
  useEffect(() => {
    if (stage !== 'universe') return;
    const a = window.setTimeout(() => setShowHint(true), 3800);
    const b = window.setTimeout(() => setShowHint(false), 10500);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [stage]);

  const openLetter = useCallback((idx: number) => {
    setShowHint(false);
    setActiveIdx(idx);
    setReadIds((prev) => {
      const id = MEMORY_LETTERS[idx].id;
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const handleOrbSelect = useCallback(
    (id: number) => {
      const idx = MEMORY_LETTERS.findIndex((l) => l.id === id);
      if (idx >= 0) openLetter(idx);
    },
    [openLetter],
  );

  const handleReadLetters = () => {
    const firstUnread = MEMORY_LETTERS.findIndex((l) => !readIds.has(l.id));
    openLetter(firstUnread >= 0 ? firstUnread : 0);
  };

  const handleNext = () => {
    if (activeIdx === null) return;
    openLetter((activeIdx + 1) % MEMORY_LETTERS.length);
  };

  const handleFinale = () => {
    setActiveIdx(null);
    setShape('heart');
    setBurstKey((k) => k + 1);
    setShowFinale(true);
    try {
      navigator.vibrate?.([30, 60, 30, 60, 120]);
    } catch {
      /* noop */
    }
  };

  const handleCleanView = () => {
    setCleanView(true);
    window.clearTimeout(cleanTimer.current);
    cleanTimer.current = window.setTimeout(() => setCleanView(false), 5000);
  };

  useEffect(() => () => window.clearTimeout(cleanTimer.current), []);

  const letterOpen = activeIdx !== null;
  const uiVisible = stage === 'universe' && !cleanView;

  return (
    <main className="fixed inset-0 select-none overflow-hidden">
      <Scene3D
        stage={stage}
        shape={shape}
        isMobile={isMobile}
        readIds={readIds}
        letterOpen={letterOpen}
        cleanView={cleanView}
        burstKey={burstKey}
        onOrbSelect={handleOrbSelect}
      />

      <AnimatePresence>{stage === 'intro' && <IntroScreen key="intro" onIgnite={() => setStage('universe')} />}</AnimatePresence>

      <HudControls
        visible={uiVisible && !letterOpen}
        shape={shape}
        onShape={setShape}
        readCount={readIds.size}
        total={MEMORY_LETTERS.length}
        muted={muted}
        onToggleMute={() => audioManager.toggleMute()}
        onReadLetters={handleReadLetters}
      />

      <AnimatePresence>
        {showHint && uiVisible && !letterOpen && !showFinale && (
          <motion.div
            key="hint"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.8 }}
            className="pointer-events-none fixed inset-x-0 bottom-28 z-30 flex justify-center px-6 sm:bottom-32"
          >
            <p className="glass animate-floaty rounded-full px-4 py-2 text-center text-[13px] font-light text-amber-50/90">
              {SITE_CONFIG.universeHint}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeIdx !== null && (
          <LetterModal
            key="letter"
            letter={MEMORY_LETTERS[activeIdx]}
            index={activeIdx}
            total={MEMORY_LETTERS.length}
            onClose={() => setActiveIdx(null)}
            onNext={handleNext}
            onFinale={handleFinale}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showFinale && !cleanView && !letterOpen && (
          <FinaleOverlay key="finale" onCleanView={handleCleanView} onClose={() => setShowFinale(false)} />
        )}
      </AnimatePresence>
    </main>
  );
}
