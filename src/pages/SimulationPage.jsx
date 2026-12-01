import React, { Suspense, lazy, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { DESTINATIONS } from '../data/puncakData';
import { generateTravelDecision } from '../utils/aiEngine';

const CorridorMap3D = lazy(() => import('../components/CorridorMap3D'));
const AIAssistantPanel = lazy(() => import('../components/AIAssistantPanel'));

const HIGHLIGHTED_DESTINATIONS = DESTINATIONS.filter((d) => [1, 2, 3].includes(d.id));

const INITIAL_MESSAGES = [
  generateTravelDecision(
    'Saya mau berangkat Sabtu pagi dari Tol Jagorawi sama keluarga dan 2 anak kecil. Jam berapa paling aman berangkat biar nggak kena macet parah?',
    6
  ),
];

export default function SimulationPage({
  simHour,
  onChangeSimHour,
  simIsWeekend,
  onToggleSimWeekend,
  weather,
  segmentSnapshots,
  snapshotsByCorridor,
  isSurgeActive,
  onToggleSurge,
  onResetSurge,
  showAiDrawer,
  onCloseAiDrawer,
  showCallouts,
  onToggleCallouts,
  isPlaying,
  onTogglePlay,
  resetSignal,
}) {
  const [activeDest, setActiveDest] = useState(null);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);

  const gadogSnapshot = snapshotsByCorridor[1];

  const handleSendMessage = (text) => {
    const userMsg = { id: Date.now(), role: 'user', text };
    const aiMsg = generateTravelDecision(text, simHour);
    setMessages((prev) => [...prev, userMsg, aiMsg]);
    if (typeof aiMsg.recommendedHour === 'number') {
      onChangeSimHour(aiMsg.recommendedHour);
    }
  };

  const handleSelectScenario = (scenario) => {
    const userMsg = { id: Date.now(), role: 'user', text: scenario.prompt };
    const aiMsg = generateTravelDecision(scenario.prompt, scenario.targetHour);
    setMessages((prev) => [...prev, userMsg, aiMsg]);
    onChangeSimHour(scenario.targetHour);
  };

  const handleFocusDestination = (dest) => {
    setActiveDest(dest);
    onCloseAiDrawer();
  };

  return (
    <div className="relative flex h-full w-full overflow-hidden">
      {/* Drawer Asisten AI Skenario */}
      <AnimatePresence>
        {showAiDrawer && (
          <motion.div
            initial={{ x: -380, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -380, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className="relative z-30 h-full w-[380px] max-w-[90vw] shrink-0 shadow-xl"
          >
            <Suspense
              fallback={
                <div className="flex h-full items-center justify-center bg-[#f6eddd] text-xs font-semibold text-slate-500">
                  Memuat Asisten AI...
                </div>
              }
            >
              <AIAssistantPanel
                messages={messages}
                onSendMessage={handleSendMessage}
                onSelectScenario={handleSelectScenario}
                onApplyHour={(h) => onChangeSimHour(h)}
                onFocusDestination={handleFocusDestination}
                gadogSnapshot={gadogSnapshot}
                selectedHour={simHour}
                onClose={onCloseAiDrawer}
              />
            </Suspense>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Area Peta 3D Kartunis + Panel Kanan + Strip Skenario Bawah */}
      <div className="relative min-w-0 flex-1">
        <Suspense
          fallback={
            <div className="flex h-full w-full items-center justify-center bg-[#f6eddd]">
              <div className="rounded-xl border border-[#d6c9b2] bg-[#fffcf7] px-5 py-3 text-xs font-bold text-[#1d2432] shadow-sm">
                MEMUAT DIORAMA KARTUN PUNCAKPINTAR...
              </div>
            </div>
          }
        >
          <CorridorMap3D
            selectedHour={simHour}
            onChangeHour={onChangeSimHour}
            simIsWeekend={simIsWeekend}
            onToggleSimWeekend={onToggleSimWeekend}
            highlightedDestinations={HIGHLIGHTED_DESTINATIONS}
            activeDest={activeDest}
            onSelectDest={setActiveDest}
            weather={weather}
            segmentSnapshots={segmentSnapshots}
            snapshotsByCorridor={snapshotsByCorridor}
            isSurgeActive={isSurgeActive}
            onToggleSurge={onToggleSurge}
            onResetSurge={onResetSurge}
            showCallouts={showCallouts}
            onToggleCallouts={onToggleCallouts}
            isPlaying={isPlaying}
            onTogglePlay={onTogglePlay}
            resetSignal={resetSignal}
          />
        </Suspense>
      </div>
    </div>
  );
}
